import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cleanid.privacy',
  appName: 'CleanID',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#080D16',
  android: {
    backgroundColor: '#080D16',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#080D16',
    },
  },
};

export default config;
