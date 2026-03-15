<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { apiSettingsStorage } from './utils/storage';
// --- 状态数据 ---
const amount = ref(0.00);
const slPriceInput = ref('');
const currentPx = ref(0);
const riskRate = 0.02;
const xpath = "/html/body/div[1]/div/div/div/div[3]/div/div[1]/div/div/div[2]/div/div[1]/div/div/a/div/span[4]";
// 点差设置
const spread = ref(0.1);

// 查询USDT余额
const fetchUSDTBalance = async () => {
  try {
    const { apiKey, apiSecret, passphrase } = await apiSettingsStorage.getValue();
    
    // 如果没有API凭证，则跳过
    if (!apiKey || !apiSecret || !passphrase) {
      console.warn('API凭证未设置，无法查询余额');
      return;
    }

    // 发送消息给background脚本来处理API调用
    const response = await browser.runtime.sendMessage({
      type: 'GET_BALANCE',
      data: {
        apiKey,
        apiSecret,
        passphrase,
        ccy: 'USDT'
      }
    });

    if (response && response.success) {
      // 解析响应数据，找到USDT余额
      // 根据OKX API响应结构，余额在data[0].details中
      const balanceData = response.data;
      if (balanceData && balanceData.length > 0) {
        const details = balanceData[0].details;
        if (details && details.length > 0) {
          const usdtDetail = details.find((d: any) => d.ccy === 'USDT');
          if (usdtDetail) {
            // 更新amount为USDT余额，保留两位小数
            const rawBalance = parseFloat(usdtDetail.cashBal) || 0;
            amount.value = parseFloat(rawBalance.toFixed(2));
            return;
          }
        }
      }
      console.warn('未找到USDT余额信息');
    } else {
      console.error('查询余额失败:', response?.error);
    }
  } catch (error) {
    console.error('查询余额时出错:', error);
  }
};

// --- 拖拽逻辑 ---
const position = ref({ x: 0, y: 0 });
const isDragging = ref(false);
let startMouseX = 0;
let startMouseY = 0;
let startPosX = 0;
let startPosY = 0;

const startDrag = (e: MouseEvent) => {
  isDragging.value = true;
  startMouseX = e.clientX;
  startMouseY = e.clientY;
  startPosX = position.value.x;
  startPosY = position.value.y;

  const onMouseMove = (e: MouseEvent) => {
    if (!isDragging.value) return;
    position.value.x = startPosX + (e.clientX - startMouseX);
    position.value.y = startPosY + (e.clientY - startMouseY);
  };

  const onMouseUp = () => {
    isDragging.value = false;
    document.removeEventListener('mousemove', onMouseMove);
    document.removeEventListener('mouseup', onMouseUp);
  };

  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mouseup', onMouseUp);
};

// --- 核心逻辑 ---
const fetchPrice = () => {
  const el = document.evaluate(xpath, document, null, XPathResult.FIRST_ORDERED_NODE_TYPE, null).singleNodeValue as HTMLElement;
  if (el) {
    currentPx.value = parseFloat(el.textContent.replace(/,/g, ""));
  }
};

const suggestedSz = computed(() => {
  const sl = parseFloat(slPriceInput.value.replace(/,/g, ""));
  const curr = currentPx.value;
  
  // 1. 获取 OKX 的合约常量 (建议从你的 instrument 接口结果中动态获取)
  const ctVal = 0.01;   // 1张 = 0.01 BTC
  const lotSz = 0.01;   // 步长精度
  const minSz = 0.01;   // 最小下单张数
  const takerFeeRate = 0.0005; // 0.05% 手续费

  if (amount.value && sl && curr && sl !== curr) {
    // 2. 计算每 1 BTC 的风险金额 (价差 + 进场手续费 + 出场手续费)
    const riskAmountTotal = amount.value * riskRate;
    const priceDiff = Math.abs(curr - sl);
    const feesPerBtc = (curr + sl) * takerFeeRate;
    
    // 3. 计算理论需要的 BTC 数量
    const totalBtcNeeded = riskAmountTotal / (priceDiff + feesPerBtc);

    // 4. 【关键步骤】将 BTC 数量转换为 OKX 的“张数”
    // 公式：张数 = 币数 / 面值
    let rawSz = totalBtcNeeded / ctVal;

    // 5. 【安全处理】向下对齐精度 (lotSz)
    // 使用 Math.floor 防止因四舍五入导致风险超出预期金额
    const finalSz = Math.floor(rawSz / lotSz) * lotSz;

    // 6. 【合规检查】检查是否小于最小下单量
    if (finalSz < minSz) return '0';

    // 返回字符串，保留到 lotSz 对应的精度（0.01 是两位小数）
    return finalSz.toFixed(2);
  }
  return '0';
});

const getSide = () => {
  const sl = parseFloat(slPriceInput.value.replace(/,/g, ""));
  if (currentPx.value > sl) {
    return 'buy';
  } else if (currentPx.value < sl) {
    return 'sell';
  } else {
    throw new Error('请误将止损价格定为市场价格');
  }
}

const getPx = (side: 'buy' | 'sell') => {
  if (side === 'buy') {
    return currentPx.value + spread.value;
  }
  if (side === 'sell') {
    return currentPx.value - spread.value;
  }
  // fallback
  return currentPx.value;
}


const handleOrder = async () => {
  const { apiKey, apiSecret, passphrase } = await apiSettingsStorage.getValue();
  const side = getSide()
  // 1. 准备数据（这里假设你已经获取了 API 配置和当前的交易数据）
  const orderData = {
    apiKey: apiKey,               // 建议从存储中获取
    apiSecret: apiSecret,
    passphrase: passphrase,
    symbol: "BTC-USDT-SWAP",           // 示例，应根据实际页面获取
    side: side,              // buy 或 sell
    sz: suggestedSz.value,        // 你定义的数量
    px: getPx(side)                   // 示例价格
  };

  // 2. 发送消息给 background.ts
  try {
    browser.runtime.sendMessage({
      type: 'PLACE_ORDER',
      data: orderData
    }).then(response => {
      console.log('下单成功：', response);
      
      alert(response.data[0].sMsg)
    }).catch(err => {
      alert('下单失败: ' + (err || '未知错误'));
    });
  } catch (error) {
    console.error('通信失败:', error);
    alert('请求发送失败，请检查插件后台状态。');
  }

  return true;
};

onMounted(() => {
  setInterval(fetchPrice, 500);
  // 查询USDT余额
  fetchUSDTBalance();
});
</script>

<template>
  <div class="calc-panel" :style="{ transform: `translate(${position.x}px, ${position.y}px)` }">
    <div class="drag-handle" @mousedown="startDrag">拖动</div>

    <h4>仓位计算器</h4>

    <div class="input-group">
      <label>当前本金(USDT):</label>
      <input type="text" :value="amount.toFixed(2)" disabled>
    </div>

    <div class="input-group">
      <label>止损价格:</label>
      <input v-model="slPriceInput" placeholder="手动输入">
    </div>

    <div class="input-group">
      <label>点差设置:</label>
      <input type="number" v-model="spread" step="0.01" min="0">
    </div>

    <hr>

    <div class="result">
      <div>当前价: <span>{{ currentPx || '--' }}</span></div>
      <div class="highlight">建议开仓: <span>{{ suggestedSz }}</span> 张</div>
    </div>

    <button class="order-btn" @click="handleOrder">下单</button>
  </div>
</template>

<style scoped>
.calc-panel {
  position: fixed;
  top: 100px;
  right: 20px;
  z-index: 999999;
  background: #1f2937;
  color: white;
  padding: 15px;
  border-radius: 8px;
  width: 200px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
  font-family: sans-serif;
  user-select: none;
}

.drag-handle {
  position: absolute;
  top: 0;
  right: 0;
  width: 40px;
  height: 40px;
  background: rgba(16, 185, 129, 0.2);
  border-radius: 0 8px 0 20px;
  cursor: move;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  color: #10b981;
}

h4 {
  margin: 0 0 10px 0;
  font-size: 14px;
  color: #10b981;
}

.input-group {
  margin-bottom: 10px;
}

.input-group label {
  display: block;
  font-size: 12px;
  margin-bottom: 4px;
}

.input-group input {
  width: 100%;
  background: #374151;
  border: none;
  color: white;
  padding: 6px;
  border-radius: 4px;
  box-sizing: border-box;
}

hr {
  border: 0;
  border-top: 1px solid #4b5563;
  margin: 10px 0;
}

.result {
  font-size: 13px;
}

.highlight {
  font-weight: bold;
  color: #fbbf24;
  margin-top: 5px;
}

.order-btn {
  width: 100%;
  margin-top: 10px;
  background: #10b981;
  border: none;
  color: white;
  padding: 8px;
  border-radius: 4px;
  cursor: pointer;
  font-weight: bold;
}

.order-btn:hover {
  background: #059669;
}
</style>
