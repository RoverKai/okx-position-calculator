<script setup lang="ts">
import { ref, onMounted, watch } from 'vue';
import { apiSettingsStorage } from '../utils/storage';

const form = ref({ apiKey: '', apiSecret: '', passphrase: '' });
const status = ref<'idle' | 'loading' | 'success' | 'error'>('idle');
const errorMsg = ref('');

// 自动保存的防抖计时器
let saveTimeout: number | null = null;

onMounted(async () => {
  const data = await apiSettingsStorage.getValue();
  if (data) form.value = { ...data };
});

// 当表单数据变化时自动保存
watch(form, (newValue) => {
  // 清除之前的计时器
  if (saveTimeout) {
    clearTimeout(saveTimeout);
  }
  // 设置新的计时器，延迟500ms保存
  saveTimeout = setTimeout(async () => {
    try {
      await apiSettingsStorage.setValue({ ...newValue });
      console.log('Settings auto-saved');
    } catch (err) {
      console.error('Auto-save failed:', err);
    }
  }, 500);
}, { deep: true });

const handleVerify = async () => {
  status.value = 'loading';
  errorMsg.value = '';

  try {
    // 从存储中获取最新的数据，而不是表单数据
    const savedData = await apiSettingsStorage.getValue();
    if (!savedData || !savedData.apiKey || !savedData.apiSecret || !savedData.passphrase) {
      status.value = 'error';
      errorMsg.value = 'Please save API settings first';
      return;
    }

    // 调用 background.ts 中的逻辑进行校验
    const result = await browser.runtime.sendMessage({
      type: 'VALIDATE_API_KEY',
      data: savedData
    });

    if (result.success) {
      status.value = 'success';
      setTimeout(() => (status.value = 'idle'), 2000);
    } else {
      status.value = 'error';
      errorMsg.value = result.msg || 'Verification failed';
    }
  } catch (err) {
    status.value = 'error';
    errorMsg.value = err.message || 'Service worker error';
    console.error(err);
  }
};
</script>

<template>
  <div class="popup-container">
    <header>
      <h3>OKX CONFIG</h3>
      <div class="subtitle">API MANAGEMENT</div>
    </header>

    <div class="form-body">
      <div class="form-item">
        <label>API KEY</label>
        <input v-model="form.apiKey" type="password" spellcheck="false" placeholder="Required" />
      </div>

      <div class="form-item">
        <label>SECRET KEY</label>
        <input v-model="form.apiSecret" type="password" spellcheck="false" placeholder="Required" />
      </div>

      <div class="form-item">
        <label>PASSPHRASE</label>
        <input v-model="form.passphrase" type="password" spellcheck="false" placeholder="Required" />
      </div>

      <div v-if="status === 'error'" class="error-banner">
        {{ errorMsg }}
      </div>

      <button @click="handleVerify" :disabled="status === 'loading'">
        <span v-if="status === 'loading'" class="loader"></span>
        <span v-else-if="status === 'success'">VERIFIED ✓</span>
        <span v-else>VERIFY</span>
      </button>
      <div class="save-hint">
        Settings are auto-saved when you stop typing
      </div>
    </div>
  </div>
</template>

<style>
/* 1. 强制消除所有浏览器的默认边距，解决白边问题 */
html,
body {
  margin: 0 !important;
  padding: 0 !important;
  background-color: #ffffff;
  width: 320px;
  overflow: hidden;
}
</style>

<style scoped>
/* 2. 黑白简约 UI 设计 */
.popup-container {
  padding: 24px;
  color: #000;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif;
}

header {
  margin-bottom: 28px;
}

header h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 1px;
}

.subtitle {
  font-size: 10px;
  color: #999;
  font-weight: 500;
  margin-top: 2px;
}

.form-item {
  margin-bottom: 20px;
}

.form-item label {
  display: block;
  font-size: 10px;
  font-weight: 700;
  color: #000;
  margin-bottom: 6px;
  letter-spacing: 0.5px;
}

input {
  width: 100%;
  background: #f4f4f4;
  border: 1px solid #f4f4f4;
  color: #000;
  padding: 12px;
  border-radius: 6px;
  box-sizing: border-box;
  font-size: 13px;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

input:focus {
  outline: none;
  background: #fff;
  border-color: #000;
}

.error-banner {
  font-size: 11px;
  color: #ff4d4f;
  margin-bottom: 16px;
  padding: 10px;
  background: #fff1f0;
  border-radius: 4px;
  border: 1px solid rgba(255, 77, 79, 0.2);
}

button {
  width: 100%;
  padding: 14px;
  background: #000;
  color: #fff;
  border: none;
  border-radius: 6px;
  font-weight: 700;
  font-size: 12px;
  cursor: pointer;
  transition: transform 0.1s, opacity 0.2s;
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 44px;
}

button:hover {
  opacity: 0.9;
}

button:active {
  transform: scale(0.98);
}

button:disabled {
  background: #eaeaea;
  color: #999;
  cursor: not-allowed;
}

/* 简约加载动画 */
.loader {
  width: 16px;
  height: 16px;
  border: 2px solid #fff;
  border-bottom-color: transparent;
  border-radius: 50%;
  animation: rotation 0.8s linear infinite;
}

@keyframes rotation {
  0% {
    transform: rotate(0deg);
  }

  100% {
    transform: rotate(360deg);
  }
}

.save-hint {
  font-size: 9px;
  color: #999;
  text-align: center;
  margin-top: 8px;
  font-style: italic;
}
</style>
