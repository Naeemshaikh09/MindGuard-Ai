import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.mindguard.ai',
  appName: 'MindGuard AI',
  webDir: 'out',
  server: {
    // For development: point to your local Next.js server
    // Remove this for production builds
    url: 'http://192.168.1.46:3000',
    cleartext: true,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#6c63ff',
      showSpinner: false,
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    StatusBar: {
      style: 'light',
      backgroundColor: '#6c63ff',
    },
  },
  android: {
    buildOptions: {
      keystorePath: 'mindguard.keystore',
      keystoreAlias: 'mindguard',
    },
  },
  ios: {
    contentInset: 'automatic',
  },
};

export default config;
