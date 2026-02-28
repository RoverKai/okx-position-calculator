import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-vue'],
  manifest: {
    permissions: [
      'storage'
    ],
    host_permissions: [
      '*://*.okx.com/*'
    ],
    browser_specific_settings: {
      gecko: {
        id: "okx-trade-tool@my-local-dev.com",
        strict_min_version: "140.0",
        data_collection_permissions: {
          required: ["none"]
        }
      },
    },
    name: 'okx_position_calculator'
  }
});
