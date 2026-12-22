import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.cleanid.app',
  appName: 'CleanID',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#0B0F14',
  android: {
    backgroundColor: '#0B0F14',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'DARK',
      backgroundColor: '#0B0F14',
    },
    CapacitorHttp: {
      enabled: true,
    },
  },
};

export default config;
