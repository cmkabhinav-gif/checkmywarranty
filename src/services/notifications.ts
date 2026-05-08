import Constants from 'expo-constants';
import { Platform } from 'react-native';

const isExpoGo = Constants.appOwnership === 'expo';
let notificationsModule: typeof import('expo-notifications') | null = null;
let configured = false;

const getNotifications = async () => {
  if (!notificationsModule) {
    notificationsModule = await import('expo-notifications');
  }

  if (!configured && notificationsModule) {
    notificationsModule.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
        shouldShowBanner: true,
        shouldShowList: true,
      }),
    });
    configured = true;
  }

  return notificationsModule;
};

export const NotificationService = {
  async ensurePermissions() {
    // In Expo Go SDK 53+, push token APIs log hard errors.
    // We keep reminder creation working and skip permission flow there.
    if (isExpoGo) return true;

    const Notifications = await getNotifications();
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;

    const requested = await Notifications.requestPermissionsAsync();
    return requested.granted;
  },

  async setupAndroidChannel() {
    if (Platform.OS !== 'android' || isExpoGo) return;
    const Notifications = await getNotifications();
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Reminders',
      importance: Notifications.AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#2563EB',
      sound: 'default',
    });
  },

  async scheduleReminderNotification(
    triggerDate: Date,
    title: string,
    body: string,
    data: Record<string, any> = {}
  ) {
    const granted = await this.ensurePermissions();
    if (!granted) return null;

    const Notifications = await getNotifications();
    await this.setupAndroidChannel();

    if (triggerDate.getTime() <= Date.now()) return null;

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: triggerDate,
        channelId: 'reminders',
      },
    });

    return id;
  },

  async sendImmediateNotification(title: string, body: string, data: Record<string, any> = {}) {
    const granted = await this.ensurePermissions();
    if (!granted) return null;

    const Notifications = await getNotifications();
    await this.setupAndroidChannel();

    const id = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        data,
        sound: 'default',
      },
      trigger: null, // Send immediately
    });

    return id;
  },

  async cancelNotifications(ids: string[]) {
    if (ids.length === 0) return;
    const Notifications = await getNotifications();
    await Promise.all(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
  },
};
