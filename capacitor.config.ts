import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hisabkitab.expensetracker',
  appName: 'Hisab Kitab',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
    backgroundColor: '#F6F7F9',
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'native',
      style: 'LIGHT',
    },
  },
};

export default config;
