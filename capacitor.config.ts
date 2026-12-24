import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.pausegrid.app',
  appName: 'PauseGrid',
  webDir: 'dist',
  backgroundColor: '#F6F3EC',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F3EC',
  },
  plugins: {
    StatusBar: {
      overlaysWebView: false,
      style: 'LIGHT',
      backgroundColor: '#F6F3EC',
    },
  },
};

export default config;
