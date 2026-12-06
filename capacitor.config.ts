import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.hisabkitab.expensetracker',
  appName: 'Hisab Kitab',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
