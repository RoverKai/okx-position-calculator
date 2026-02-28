import { createApp } from 'vue'
import App from './App.vue'
export default defineContentScript({
  matches: ['https://www.okx.com/zh-hans/trade-swap/btc-usdt-swap'],
  main(ctx) {
    // 1. 手动创建一个容器
    const container = document.createElement('div');
    container.id = 'my-calc-app-root';
    document.body.appendChild(container);

    // 2. 正常挂载 Vue
    const app = createApp(App);
    app.mount(container);

    // 3. 这里的清理逻辑可选
    ctx.onInvalidated(() => {
      app.unmount();
      container.remove();
    });
  },
});
