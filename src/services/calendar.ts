import { Alert, Platform } from 'react-native';

export const CalendarSyncService = {
  async requestPermissions() {
    try {
      const Calendar = require('expo-calendar');
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      return status === 'granted';
    } catch (e) {
      Alert.alert('Module Missing', 'Please run: npx expo install expo-calendar');
      return false;
    }
  },

  async syncToCalendar(title: string, date: Date, notes?: string) {
    try {
      const Calendar = require('expo-calendar');
      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Calendar access is required to sync events.');
        return false;
      }

      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      let defaultCalendar = Platform.OS === 'ios'
        ? await Calendar.getDefaultCalendarAsync()
        : calendars.find((c: any) => c.isPrimary) || calendars[0];

      if (!defaultCalendar && Platform.OS === 'ios') {
        defaultCalendar = calendars[0];
      }

      if (!defaultCalendar) {
        Alert.alert('Error', 'No calendar found on device');
        return false;
      }

      const endDate = new Date(date.getTime() + 60 * 60 * 1000); // Default to 1 hour event

      await Calendar.createEventAsync(defaultCalendar.id, {
        title,
        startDate: date,
        endDate: endDate,
        notes: notes || 'Synced from CheckMyWarranty',
      });

      return true;
    } catch (e: any) {
      console.log('Calendar Sync Error:', e);
      Alert.alert('Error', 'Failed to sync to device calendar. Ensure expo-calendar is installed.');
      return false;
    }
  }
};
