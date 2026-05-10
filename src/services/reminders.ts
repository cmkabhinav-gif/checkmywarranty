import { supabase } from './supabase';
import { useAuthStore } from '../store/authStore';
import { NotificationService } from './notifications';

export type ReminderUnit = 'hours' | 'days' | 'weeks';
export type ReminderStatus = 'upcoming' | 'overdue' | 'completed';

export interface ReminderInstance {
  beforeValue: number;
  beforeUnit: ReminderUnit;
}

export interface ReminderMetadata {
  title: string;
  subtitle?: string;
  category: string;
  reminderTime?: string;
  description?: string;
  tags: string[];
  isRecurring: boolean;
  recurringInterval: 'weekly' | 'monthly' | 'yearly';
  hasSnooze: boolean;
  snoozeValue: number;
  snoozeUnit: ReminderUnit;
  reminderInstances: ReminderInstance[];
  notificationIds?: string[];
}

const JSON_PREFIX = 'cmw_reminder:';

const getOffsetMs = (value: number, unit: ReminderUnit) => {
  const safeValue = Math.max(1, value || 1);
  switch (unit) {
    case 'hours':
      return safeValue * 60 * 60 * 1000;
    case 'days':
      return safeValue * 24 * 60 * 60 * 1000;
    case 'weeks':
      return safeValue * 7 * 24 * 60 * 60 * 1000;
    default:
      return safeValue * 24 * 60 * 60 * 1000;
  }
};

const toSafeMetadata = (message: string | null, reminderDate: string) => {
  const fallback: ReminderMetadata = {
    title: 'Reminder',
    category: 'other',
    tags: [],
    isRecurring: false,
    recurringInterval: 'monthly',
    hasSnooze: false,
    snoozeValue: 15,
    snoozeUnit: 'hours',
    reminderInstances: [{ beforeValue: 1, beforeUnit: 'days' }],
    reminderTime: new Date(reminderDate).toISOString().slice(11, 16),
  };

  if (!message || !message.startsWith(JSON_PREFIX)) return fallback;
  try {
    return { ...fallback, ...JSON.parse(message.slice(JSON_PREFIX.length)) };
  } catch {
    return fallback;
  }
};

const toStatus = (isActive: boolean | null, reminderDate: string): ReminderStatus => {
  if (isActive === false) return 'completed';
  return new Date(reminderDate).getTime() < Date.now() ? 'overdue' : 'upcoming';
};

const normalizeReminderDateTime = (dateText: string, timeText?: string) => {
  const base = `${dateText}T${timeText || '09:00'}:00`;
  return new Date(base);
};

export const ReminderCategories = [
  { id: 'bills', name: 'Bill Payments' },
  { id: 'insurance', name: 'Insurance Renewals' },
  { id: 'loans', name: 'Loan & EMI' },
  { id: 'licenses', name: 'License Renewals' },
  { id: 'subscriptions', name: 'Subscription Renewals' },
  { id: 'travel', name: 'Travel Bookings' },
  { id: 'personal', name: 'Personal Events' },
  { id: 'appointments', name: 'Appointments' },
  { id: 'other', name: 'Other Reminders' },
];

export const getReminderCategoryName = (id?: string) =>
  ReminderCategories.find((c) => c.id === id)?.name || 'Other Reminders';

export const RemindersService = {
  async getReminders() {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('user_id', session.user.id)
        .order('reminder_date', { ascending: true });

      if (error) throw error;

      const normalized =
        data?.map((row) => {
          const metadata = toSafeMetadata(row.message, row.reminder_date);
          return {
            ...row,
            metadata,
            status: toStatus(row.is_active, row.reminder_date),
          };
        }) || [];

      return { data: normalized, error: null };
    } catch (error: any) {
      return { data: null, error };
    }
  },

  async getReminderById(id: string) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('reminders')
        .select('*')
        .eq('id', id)
        .eq('user_id', session.user.id)
        .single();

      if (error) throw error;

      const metadata = toSafeMetadata(data.message, data.reminder_date);
      return {
        data: {
          ...data,
          metadata,
          status: toStatus(data.is_active, data.reminder_date),
        },
        error: null,
      };
    } catch (error: any) {
      return { data: null, error };
    }
  },

  async saveReminder(input: {
    id?: string;
    date: string;
    time?: string;
    metadata: ReminderMetadata;
  }) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const dueAt = normalizeReminderDateTime(input.date, input.time || input.metadata.reminderTime);
      const notificationIds: string[] = [];

      for (const instance of input.metadata.reminderInstances) {
        const trigger = new Date(dueAt.getTime() - getOffsetMs(instance.beforeValue, instance.beforeUnit));
        const notifId = await NotificationService.scheduleReminderNotification(
          trigger,
          input.metadata.title,
          input.metadata.subtitle || `Due on ${dueAt.toLocaleString()}`,
          {
            reminderType: 'custom',
          }
        );
        if (notifId) notificationIds.push(notifId);
      }

      const payloadMessage = `${JSON_PREFIX}${JSON.stringify({
        ...input.metadata,
        reminderTime: input.time || input.metadata.reminderTime || '',
        notificationIds,
      })}`;

      if (input.id) {
        const previous = await this.getReminderById(input.id);
        if (previous.data?.metadata?.notificationIds?.length) {
          await NotificationService.cancelNotifications(previous.data.metadata.notificationIds);
        }

        const { data, error } = await supabase
          .from('reminders')
          .update({
            reminder_date: dueAt.toISOString(),
            message: payloadMessage,
            is_active: true,
          })
          .eq('id', input.id)
          .eq('user_id', session.user.id)
          .select('*')
          .single();

        if (error) throw error;
        return { data, error: null };
      }

      const { data, error } = await supabase
        .from('reminders')
        .insert({
          user_id: session.user.id,
          reminder_date: dueAt.toISOString(),
          message: payloadMessage,
          is_active: true,
        })
        .select('*')
        .single();

      if (error) throw error;
      return { data, error: null };
    } catch (error: any) {
      return { data: null, error };
    }
  },

  async deleteReminder(id: string) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const current = await this.getReminderById(id);
      if (current.data?.metadata?.notificationIds?.length) {
        await NotificationService.cancelNotifications(current.data.metadata.notificationIds);
      }

      const { error } = await supabase
        .from('reminders')
        .delete()
        .eq('id', id)
        .eq('user_id', session.user.id);

      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  },

  async snoozeReminder(id: string, minutes: number) {
    const reminder = await this.getReminderById(id);
    if (!reminder.data) return { error: new Error('Reminder not found') };

    const trigger = new Date(Date.now() + minutes * 60 * 1000);
    const notifId = await NotificationService.scheduleReminderNotification(
      trigger,
      reminder.data.metadata.title,
      reminder.data.metadata.subtitle || 'Snoozed reminder',
      { reminderId: id, snoozed: true }
    );

    if (!notifId) return { error: new Error('Unable to schedule snooze notification') };
    return { error: null };
  },

  async markAsCompleted(id: string) {
    try {
      const { session } = useAuthStore.getState();
      if (!session?.user) throw new Error('User not authenticated');

      const current = await this.getReminderById(id);
      if (current.data?.metadata?.notificationIds?.length) {
        await NotificationService.cancelNotifications(current.data.metadata.notificationIds);
      }

      const { error } = await supabase
        .from('reminders')
        .update({ is_active: false })
        .eq('id', id)
        .eq('user_id', session.user.id);

      if (error) throw error;
      return { error: null };
    } catch (error: any) {
      return { error };
    }
  },
};
