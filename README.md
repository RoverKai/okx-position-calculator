# 价格行为学仓位计算器 - 浏览器插件

基于价格行为学（Price Action）的交易仓位计算器，专为 OKX 交易平台设计。本插件帮助交易者根据当前市场价格、止损价位和风险偏好，快速计算建议的开仓张数，并支持一键模拟下单。

## 功能特性

- **实时价格获取**：自动从 OKX 交易页面抓取当前 BTC/USDT 永续合约价格。
- **智能仓位计算**：根据用户输入的本金、止损价格和风险比例（默认 2%），计算符合风险管理的建议开仓张数。
- **一键模拟下单**：与 OKX API 集成（需配置 API 密钥），可在插件内直接发送模拟订单。
- **可拖拽悬浮窗**：计算器面板可随意拖拽，不遮挡交易界面。
- **自适应精度处理**：遵循 OKX 合约的合约面值、最小下单量等规则，确保计算结果符合交易所要求。

## 安装与构建

### 环境要求

- Node.js 18 或更高版本
- npm 或 yarn

### 步骤

1. **克隆仓库**
   ```bash
   git clone https://github.com/RoverKai/okx-position-calculator.git
   cd okx-position-calculator
   ```

2. **安装依赖**
   ```bash
   npm install
   # 或
   yarn install
   ```

3. **开发模式运行**
   ```bash
   npm run dev
   ```
   此命令会启动开发服务器，并在浏览器中加载插件。

4. **构建生产版本**
   ```bash
   npm run build
   ```
   构建后的文件位于 `dist` 目录，可用于加载到浏览器扩展中。

## 配置说明

### 1. API 密钥设置

插件需要 OKX API 密钥才能执行下单操作。在插件中首次使用时，需要配置以下信息：

- **API Key**
- **API Secret**
- **Passphrase**

这些信息通过插件的存储机制（`entrypoints/utils/storage.ts`）安全保存。

### 2. 合约参数

计算器内置了 OKX BTC/USDT 永续合约的默认参数：
- 合约面值（ctVal）：0.01 BTC
- 最小下单量（minSz）：0.01 张
- 步长精度（lotSz）：0.01 张
- Taker 手续费率（takerFeeRate）：0.05%

如需调整这些参数，请修改 `entrypoints/App.vue` 中的 `suggestedSz` 计算部分。

## 使用方法

### 1. 加载插件

1. 构建项目后，打开浏览器扩展管理页面（例如 Chrome 的 `chrome://extensions/`）。
2. 启用“开发者模式”。
3. 点击“加载已解压的扩展程序”，选择项目的 `dist` 目录。

### 2. 访问 OKX 交易页面

打开 [OKX BTC/USDT 永续合约交易页面](https://www.okx.com/zh-hans/trade-swap/btc-usdt-swap)。

插件会自动在页面右上角注入计算器悬浮窗。

### 3. 使用计算器

1. **输入本金**：在“当前本金(USDT)”框中输入您的交易本金。
2. **输入止损价格**：在“止损价格”框中输入您计划的止损价位。
3. **查看建议**：计算器会实时显示当前价格和建议开仓张数。
4. **一键下单**：点击“一键下单 (模拟)”按钮，插件将使用配置的 API 密钥发送订单到 OKX。

### 4. 拖拽面板

点击面板右上角的“拖动”区域，可以随意移动计算器位置，以适应您的交易界面布局。

## 技术架构

- **前端框架**：Vue 3 + TypeScript
- **构建工具**：WXT（基于 Vite 的浏览器扩展框架）
- **样式**：Scoped CSS
- **通信**：使用浏览器扩展的 `runtime.sendMessage` 与后台脚本（background.ts）通信
- **数据存储**：使用 WXT 的存储 API 安全保存用户配置

## 文件结构

```
项目根目录/
├── entrypoints/
│   ├── App.vue              # 主 Vue 组件（计算器界面）
│   ├── content.ts           # 内容脚本，负责在 OKX 页面注入组件
│   ├── popup/               # 插件弹出窗口（如有）
│   ├── background.ts        # 后台脚本，处理订单请求
│   └── utils/storage.ts     # 存储工具，管理 API 设置
├── public/                  # 静态资源（图标等）
├── wxt.config.ts            # WXT 配置文件
└── package.json
```

## 注意事项

1. **风险提示**：本工具提供的建议仅供参考，实际交易需根据个人风险承受能力谨慎决策。
2. **API 安全**：请妥善保管您的 OKX API 密钥，切勿泄露给他人。
3. **兼容性**：目前仅支持 OKX BTC/USDT 永续合约交易页面，其他交易对需调整代码。
4. **更新维护**：OKX 页面结构可能变更，若价格抓取失效，请更新 `entrypoints/App.vue` 中的 `xpath` 变量。

## 常见问题

### Q: 计算器面板没有显示？
A: 请确保：
   - 已正确加载插件
   - 访问的 URL 为 `https://www.okx.com/zh-hans/trade-swap/btc-usdt-swap`
   - 浏览器扩展已启用

### Q: 下单失败？
A: 请检查：
   - API 密钥是否正确配置
   - 网络连接是否正常
   - 浏览器控制台是否有错误信息

### Q: 如何修改风险比例？
A: 目前风险比例固定为 2%。如需修改，请编辑 `entrypoints/App.vue` 中的 `riskRate` 变量。

## 开发与贡献

欢迎提交 Issue 和 Pull Request 来改进本插件。

1. Fork 本仓库
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

## 许可证

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE) 文件（如有）。

## 致谢

- 感谢 WXT 团队提供的优秀浏览器扩展框架。
- 感谢 Vue.js 团队的前端框架支持。
- 感谢 OKX 提供的交易平台和 API。

---

**免责声明**：本工具为开源项目，作者不对任何因使用本工具导致的交易损失负责。交易有风险，投资需谨慎。
