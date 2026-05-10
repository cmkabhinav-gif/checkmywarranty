import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, ChevronLeft, ChevronRight, FileText, Heart, Gift, Shield, Droplet, CreditCard, Briefcase, Plane, Clock, MoreHorizontal, Check } from 'lucide-react-native';
import { RemindersService } from '@/src/services/reminders';

const categories = [
  { id: 'bills', name: 'Bill Payments', icon: FileText, color: '#EBF4FF' },
  { id: 'insurance', name: 'Insurance Renewals', icon: Shield, color: '#F0FDF4' },
  { id: 'loans', name: 'Loan & EMI', icon: CreditCard, color: '#FEF3E2' },
  { id: 'licenses', name: 'License Renewals', icon: Briefcase, color: '#FDF2F8' },
  { id: 'subscriptions', name: 'Subscriptions', icon: Droplet, color: '#F0F9FF' },
  { id: 'travel', name: 'Travel Bookings', icon: Plane, color: '#F5F3FF' },
  { id: 'personal', name: 'Personal Events', icon: Heart, color: '#ECFDF5' },
  { id: 'appointments', name: 'Appointments', icon: Clock, color: '#FEF2F2' },
  { id: 'other', name: 'Other Reminders', icon: Gift, color: '#F8FAFC' },
];

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function RemindersCalendarScreen() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [reminders, setReminders] = useState<any[]>([]);
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [upcomingThreshold, setUpcomingThreshold] = useState(15);
  const [showThresholdModal, setShowThresholdModal] = useState(false);
  const [tempThreshold, setTempThreshold] = useState('15');

  const fetchReminders = async () => {
    setLoading(true);
    const { data } = await RemindersService.getReminders();
    setReminders(data || []);
    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchReminders();
    }, [])
  );

  const getEventType = (date: string, status: string) => {
    if (status === 'completed') return 'completed';
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const eventDate = new Date(date);
    eventDate.setHours(0, 0, 0, 0);
    const daysLeft = (eventDate.getTime() - today.getTime()) / (1000 * 3600 * 24);
    
    if (daysLeft < 0) return 'overdue';
    if (daysLeft <= upcomingThreshold) return 'dueSoon';
    return 'upcoming';
  };

  const reminderEvents = useMemo(
    () =>
      reminders.map((item) => {
        const dateStr = item.reminder_date.slice(0, 10);
        return {
          id: item.id,
          date: dateStr,
          title: item.metadata?.title || 'Reminder',
          type: getEventType(dateStr, item.status),
          status: item.status,
          category: item.metadata?.category || 'other',
          time: new Date(item.reminder_date).toLocaleString(),
          canSnooze: true,
        };
      }),
    [reminders, upcomingThreshold]
  );

  const handleBack = () => {
    router.back();
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    if (direction === 'prev') {
      newDate.setMonth(currentDate.getMonth() - 1);
    } else {
      newDate.setMonth(currentDate.getMonth() + 1);
    }
    setCurrentDate(newDate);
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(day);
    }
    return days;
  };

  const hasEvent = (day: number) => {
    if (!day) return false;
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    return reminderEvents.some(event => event.date === dateStr);
  };

  const getDayEventType = (day: number) => {
    if (!day) return null;
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const event = reminderEvents.find(event => event.date === dateStr);
    return event?.type || null;
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'dueSoon': return '#EA580C'; // orange
      case 'upcoming': return '#059669'; // green
      case 'overdue': return '#DC2626'; // red
      case 'completed': return '#6B7280'; // gray
      default: return '#6B7280';
    }
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const selectedEvents = useMemo(() => {
    if (!selectedDateStr) return [];
    return reminderEvents.filter(event => event.date === selectedDateStr);
  }, [reminderEvents, selectedDateStr]);

  const upcomingEventsList = reminderEvents
    .filter(event => new Date(event.date) >= new Date() && event.status !== 'completed')
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 8);

  const handleDayPress = (day: number) => {
    if (!day) return;
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDateStr(prev => prev === dateStr ? null : dateStr);
  };

  const handleToggleThreshold = () => {
    setTempThreshold(upcomingThreshold.toString());
    setShowThresholdModal(true);
  };

  const applyThreshold = () => {
    const parsed = parseInt(tempThreshold, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setUpcomingThreshold(parsed);
    }
    setShowThresholdModal(false);
  };

  const handleSnooze = async (reminderId: string) => {
    await RemindersService.snoozeReminder(reminderId, 15);
  };

  const handleComplete = async (reminderId: string) => {
    await RemindersService.markAsCompleted(reminderId);
    fetchReminders();
  };

  const renderReminderCard = (reminder: any) => {
    const iconMatch = categories.find((c) => c.id === reminder.category);
    const IconComponent = iconMatch?.icon || Gift;

    return (
      <TouchableOpacity
        key={reminder.id}
        style={styles.reminderCard}
        onPress={() => router.push(`/reminder-details?id=${reminder.id}`)}
      >
        <View style={[styles.reminderIcon, { backgroundColor: iconMatch?.color || '#F8FAFC' }]}>
          <IconComponent size={24} color="#6B7280" />
        </View>
        <View style={styles.reminderContent}>
          <View style={styles.reminderHeader}>
            <Text style={styles.reminderTitle} numberOfLines={1}>{reminder.title}</Text>
            <View style={styles.reminderActions}>
              {reminder.canSnooze && reminder.status !== 'completed' && (
                <>
                  <TouchableOpacity
                    style={styles.snoozeButton}
                    onPress={() => handleComplete(reminder.id)}
                  >
                    <Check size={16} color="#059669" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.snoozeButton}
                    onPress={() => handleSnooze(reminder.id)}
                  >
                    <Clock size={16} color="#6B7280" />
                  </TouchableOpacity>
                </>
              )}
              <TouchableOpacity style={styles.moreButton} onPress={() => router.push(`/add-reminder?mode=edit&id=${reminder.id}`)}>
                <MoreHorizontal size={20} color="#9CA3AF" />
              </TouchableOpacity>
            </View>
          </View>
          <Text style={styles.reminderBrand}>{iconMatch?.name || 'General'}</Text>
          <View style={styles.reminderFooter}>
            <Text style={styles.reminderTime}>{reminder.time}</Text>
            <View style={[styles.statusBadge, { backgroundColor: `${getEventColor(reminder.type)}15` }]}>
              <Text style={[styles.statusText, { color: getEventColor(reminder.type) }]}>
                {reminder.type === 'dueSoon' ? 'Due Soon' : reminder.type === 'overdue' ? 'Overdue' : reminder.type === 'completed' ? 'Completed' : 'Upcoming'}
              </Text>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Reminders Calendar</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <ActivityIndicator size="large" color="#1F2937" style={{ marginTop: 20 }} />
        ) : (
          <>
        {/* Calendar Grid */}
        <View style={styles.calendar}>
          {/* Calendar Header */}
          <View style={styles.calendarHeader}>
            <TouchableOpacity 
              style={styles.navButton} 
              onPress={() => navigateMonth('prev')}
            >
              <ChevronLeft size={24} color="#1F2937" />
            </TouchableOpacity>
            
            <Text style={styles.monthYear}>
              {months[currentDate.getMonth()]} {currentDate.getFullYear()}
            </Text>
            
            <TouchableOpacity 
              style={styles.navButton} 
              onPress={() => navigateMonth('next')}
            >
              <ChevronRight size={24} color="#1F2937" />
            </TouchableOpacity>
          </View>
          {/* Day headers */}
          <View style={styles.dayHeaders}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day, idx) => (
              <Text
                key={day}
                style={[
                  styles.dayHeader,
                  (idx === 0 || idx === 6) && styles.weekendHeader,
                ]}
              >
                {day}
              </Text>
            ))}
          </View>

          {/* Calendar days */}
          <View style={styles.daysGrid}>
            {getDaysInMonth(currentDate).map((day, index) => {
              const eventType = getDayEventType(day);
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayCell,
                    hasEvent(day) && styles.dayWithEvent,
                    hasEvent(day) && { backgroundColor: `${getEventColor(eventType as string)}20` },
                    isToday(day) && styles.todayCell,
                    day && selectedDateStr === `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` && styles.daySelected,
                  ]}
                  disabled={!day}
                  onPress={() => handleDayPress(day as number)}
                >
                  {day && (
                    <>
                      <Text style={[
                        styles.dayText,
                        hasEvent(day) && { color: getEventColor(eventType as string), fontWeight: '600' },
                        isToday(day) && styles.todayText,
                      ]}>
                        {day}
                      </Text>
                      {hasEvent(day) && (
                        <View style={[
                          styles.eventDot,
                          { backgroundColor: getEventColor(eventType as string) }
                        ]} />
                      )}
                    </>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Minimalist Legend & Settings */}
        <View style={styles.minimalLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#059669' }]} />
            <Text style={styles.legendText}>Upcoming</Text>
          </View>
          <TouchableOpacity style={styles.legendItem} onPress={handleToggleThreshold}>
            <View style={[styles.legendDot, { backgroundColor: '#EA580C' }]} />
            <Text style={styles.legendTextClickable}>Due Soon (&lt; {upcomingThreshold}d)</Text>
          </TouchableOpacity>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
            <Text style={styles.legendText}>Overdue</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#6B7280' }]} />
            <Text style={styles.legendText}>Completed</Text>
          </View>
        </View>

        <Modal
          visible={showThresholdModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowThresholdModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.modalContent}>
              <Text style={styles.modalTitle}>Set "Due Soon" Threshold</Text>
              <Text style={styles.modalDesc}>How many days before the due date should a reminder be marked as "Due Soon"?</Text>
              <TextInput
                style={styles.modalInput}
                value={tempThreshold}
                onChangeText={setTempThreshold}
                keyboardType="numeric"
              />
              <View style={styles.modalActions}>
                <TouchableOpacity style={styles.modalCancelBtn} onPress={() => setShowThresholdModal(false)}>
                  <Text style={styles.modalCancelText}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.modalApplyBtn} onPress={applyThreshold}>
                  <Text style={styles.modalApplyText}>Apply</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Selected Events */}
        {selectedDateStr && (
          <View style={styles.upcomingSection}>
            <Text style={styles.upcomingTitle}>Reminders for {new Date(selectedDateStr).toLocaleDateString()}</Text>
            {selectedEvents.length === 0 ? (
              <Text style={styles.noEventsText}>No reminders for this date</Text>
            ) : (
              selectedEvents.map(renderReminderCard)
            )}
          </View>
        )}

        {/* Upcoming Events */}
        {!selectedDateStr && (
          <View style={styles.upcomingSection}>
            <Text style={styles.upcomingTitle}>Upcoming Reminders</Text>
            {upcomingEventsList.map(renderReminderCard)}
            {upcomingEventsList.length === 0 && (
              <Text style={styles.noEventsText}>No upcoming reminders found.</Text>
            )}
          </View>
        )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
  },
  placeholder: {
    width: 40,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  navButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
  },
  monthYear: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1D4ED8',
  },
  calendar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 20,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.05,
    shadowRadius: 20,
    elevation: 4,
    marginBottom: 24,
  },
  dayHeaders: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  dayHeader: {
    flex: 1,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '600',
    color: '#1F2937',
  },
  weekendHeader: {
    color: '#6B7280',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  dayWithEvent: {
    borderRadius: 12,
  },
  todayCell: {
    borderWidth: 1.5,
    borderColor: '#3B82F6',
    borderRadius: 12,
  },
  daySelected: {
    borderWidth: 2,
    borderColor: '#1D4ED8',
    borderRadius: 12,
  },
  dayText: {
    fontSize: 15,
    color: '#374151',
    fontWeight: '500',
  },
  todayText: {
    color: '#3B82F6',
    fontWeight: '700',
  },
  eventDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    marginTop: 2,
  },
  minimalLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 24,
    paddingHorizontal: 12,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  legendTextClickable: {
    fontSize: 13,
    color: '#1D4ED8',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFF',
    width: '100%',
    borderRadius: 20,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.1,
    shadowRadius: 20,
    elevation: 10,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  modalDesc: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 24,
    backgroundColor: '#F9FAFB',
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 10,
    backgroundColor: '#F3F4F6',
  },
  modalCancelText: {
    color: '#4B5563',
    fontWeight: '600',
    fontSize: 14,
  },
  modalApplyBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    backgroundColor: '#3B82F6',
  },
  modalApplyText: {
    color: '#FFF',
    fontWeight: '600',
    fontSize: 14,
  },
  upcomingSection: {
    marginTop: 8,
  },
  upcomingTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 16,
  },
  noEventsText: {
    fontSize: 14,
    color: '#6B7280',
    fontStyle: 'italic',
    textAlign: 'center',
    paddingVertical: 12,
  },
  reminderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  reminderIcon: {
    width: 64,
    height: 64,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reminderContent: {
    flex: 1,
    marginLeft: 16,
    minHeight: 64,
    justifyContent: 'space-between',
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  reminderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  reminderActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  moreButton: {
    padding: 4,
    marginLeft: 4,
  },
  snoozeButton: {
    padding: 4,
  },
  reminderBrand: {
    fontSize: 14,
    color: '#6B7280',
  },
  reminderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  reminderTime: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
});