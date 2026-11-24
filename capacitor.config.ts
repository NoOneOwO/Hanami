import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.sakuragarden.app',
  appName: 'Sakura Garden',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_sakura',
      iconColor: '#d98fa4',
    },
  },
}

export default config
