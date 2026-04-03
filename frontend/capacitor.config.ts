// Capacitor config — install @capacitor/cli to use this
// npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
// See README.md for full mobile app setup instructions

const config = {
  appId: 'com.mindguard.ai',
  appName: 'MindGuard AI',
  webDir: 'out',
  server: {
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
  },
};

export default config;
