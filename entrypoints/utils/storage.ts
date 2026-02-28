import { storage } from 'wxt/utils/storage';

interface ApiSettings {
  apiKey: string;
  apiSecret: string;
  passphrase: string;
}

// 定义一个名为 'local:settings' 的存储项
export const apiSettingsStorage = storage.defineItem<ApiSettings>('local:settings', {
  defaultValue: {
    apiKey: '',
    apiSecret: '',
    passphrase: '',
  },
});