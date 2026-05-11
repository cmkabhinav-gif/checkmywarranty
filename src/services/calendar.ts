import { Alert, Platform } from 'react-native';

// ─── Debug helper ────────────────────────────────────────────────────────────
const DEBUG = true;
const log = (...args: any[]) => {
  if (DEBUG) console.log('[CalendarSync]', ...args);
};

// Parse a YYYY-MM-DD string as LOCAL midnight (not UTC midnight)
const parseDateLocal = (dateInput: string | Date): Date => {
  if (dateInput instanceof Date) return dateInput;
  const parts = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (parts) {
    // Using individual args avoids UTC-only parsing of date-only strings
    return new Date(
      parseInt(parts[1]),
      parseInt(parts[2]) - 1,
      parseInt(parts[3])
    );
  }
  return new Date(dateInput);
};

export const CalendarSyncService = {
  async requestPermissions() {
    try {
      const Calendar = require('expo-calendar');
      log('Requesting calendar permissions...');
      const { status } = await Calendar.requestCalendarPermissionsAsync();
      log('Calendar permission status:', status);

      if (Platform.OS === 'ios') {
        try {
          const { status: rStatus } = await Calendar.requestRemindersPermissionsAsync();
          log('Reminders permission status:', rStatus);
        } catch (e) {
          log('Reminders permission not available (ok on Android)');
        }
      }
      return status === 'granted';
    } catch (e: any) {
      log('Permission request error:', e?.message);
      return false;
    }
  },

  async syncToCalendar(title: string, date: Date | string, notes?: string, allDay: boolean = true) {
    try {
      const Calendar = require('expo-calendar');
      log('--- Starting syncToCalendar ---');
      log('Input title:', title);
      log('Input date:', date);
      log('Input notes:', notes);
      log('Platform:', Platform.OS);

      const hasPermission = await this.requestPermissions();
      if (!hasPermission) {
        Alert.alert('Permission Denied', 'Calendar access is required to sync events.');
        return false;
      }

      // List all calendars for debugging
      const calendars = await Calendar.getCalendarsAsync(Calendar.EntityTypes.EVENT);
      log('All calendars found:', calendars.length);
      calendars.forEach((c: any, i: number) => {
        log(`  [${i}] id=${c.id} title="${c.title}" isPrimary=${c.isPrimary} allowsMod=${c.allowsModifications} type=${c.type} source=${c.source?.name}`);
      });

      let defaultCalendar: any = null;

      if (Platform.OS === 'ios') {
        defaultCalendar = await Calendar.getDefaultCalendarAsync();
        log('iOS default calendar:', defaultCalendar?.title, defaultCalendar?.id);
      } else {
        // Android priority:
        // 1. Primary writable calendar from a Google/email account (source contains '@')
        // 2. Any writable calendar from a Google/email account
        // 3. Any primary writable calendar (non-local)
        // 4. Any primary writable calendar
        // 5. Any writable calendar
        // We AVOID 'local account' calendars because they don't sync to Google Calendar
        //   and cause "Sync error" notifications in the Google Calendar app.
        defaultCalendar =
          calendars.find(
            (c: any) =>
              c.allowsModifications &&
              c.isPrimary &&
              c.source?.name?.includes('@')
          ) ||
          calendars.find(
            (c: any) =>
              c.allowsModifications && c.source?.name?.includes('@')
          ) ||
          calendars.find(
            (c: any) =>
              c.allowsModifications &&
              c.isPrimary &&
              c.source?.name !== 'local account'
          ) ||
          calendars.find((c: any) => c.allowsModifications && c.isPrimary) ||
          calendars.find((c: any) => c.allowsModifications);

        log(
          'Selected Android calendar:',
          defaultCalendar?.title,
          '| id:',
          defaultCalendar?.id,
          '| source:',
          defaultCalendar?.source?.name
        );
      }

      if (!defaultCalendar) {
        log('ERROR: No writable calendar found');
        Alert.alert(
          'No Calendar Found',
          'No writable calendar was found. Please ensure a Google account is set up with calendar access.'
        );
        return false;
      }

      // Parse date safely as local time (YYYY-MM-DD strings must not be parsed as UTC)
      const startDate = parseDateLocal(date);
      log('Parsed startDate:', startDate.toString());
      log('startDate ISO:', startDate.toISOString());

      if (isNaN(startDate.getTime())) {
        log('ERROR: Invalid date after parsing');
        Alert.alert('Invalid Date', 'The provided date is not valid. Please try again.');
        return false;
      }

      // Build event start/end times
      let eventStart: Date;
      let eventEnd: Date;

      if (allDay) {
        eventStart = new Date(startDate);
        eventStart.setHours(0, 0, 0, 0);
        eventEnd = new Date(startDate);
        eventEnd.setHours(23, 59, 59, 999);
      } else {
        eventStart = startDate;
        eventEnd = new Date(startDate.getTime() + 60 * 60 * 1000);
      }

      const localTZ = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
      log('Local timezone:', localTZ);
      log('eventStart:', eventStart.toString());
      log('eventEnd:', eventEnd.toString());

      const eventDetails: any = {
        title,
        startDate: eventStart,
        endDate: eventEnd,
        notes: notes || 'Synced from CheckMyWarranty',
        allDay,
        timeZone: localTZ,
      };

      if (Platform.OS === 'android') {
        eventDetails.endTimeZone = localTZ;
      }

      log('Creating event with details:', JSON.stringify({
        ...eventDetails,
        startDate: eventDetails.startDate.toString(),
        endDate: eventDetails.endDate.toString(),
      }));

      const eventId = await Calendar.createEventAsync(defaultCalendar.id, eventDetails);
      log('Event created successfully! eventId:', eventId);
      return true;
    } catch (e: any) {
      log('ERROR in syncToCalendar:', e?.message);
      log('Error code:', e?.code);
      log('Full error:', JSON.stringify(e));
      console.error('[CalendarSync] Full error object:', e);

      const msg: string = e?.message || '';

      if (msg.toLowerCase().includes('permission') || msg.includes('CALENDAR_ACCESS_DENIED')) {
        Alert.alert(
          'Permission Error',
          'Calendar permission was denied. Please enable it in device Settings → Apps → [Your App] → Permissions.'
        );
      } else if (msg.includes('calendarIdentifier') || msg.includes('calendarId')) {
        Alert.alert(
          'Calendar Error',
          'Could not find a valid calendar to write to. Check that your Google Calendar account is synced on your device.'
        );
      } else {
        Alert.alert(
          'Sync Failed',
          `Calendar sync failed: ${msg || 'Unknown error'}. Check the Expo logs for details.`
        );
      }
      return false;
    }
  },
};
