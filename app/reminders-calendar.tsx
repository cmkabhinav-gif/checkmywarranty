import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, ChevronLeft, ChevronRight, Bell, Clock } from 'lucide-react-native';
import { RemindersService } from '@/src/services/reminders';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function RemindersCalendarScreen() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [reminders, setReminders] = useState<any[]>([]);
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      const fetchReminders = async () => {
        const { data } = await RemindersService.getReminders();
        setReminders(data || []);
      };
      fetchReminders();
    }, [])
  );

  const reminderEvents = useMemo(
    () =>
      reminders.map((item) => ({
        id: item.id,
        date: item.reminder_date.slice(0, 10),
        title: item.metadata?.title || 'Reminder',
        type: item.status,
        priority: item.metadata?.isRecurring ? 'medium' : 'low',
      })),
    [reminders]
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
    
    // Add empty cells for days before the first day of the month
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    
    // Add days of the month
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

  const getEventType = (day: number) => {
    if (!day) return null;
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const event = reminderEvents.find(event => event.date === dateStr);
    return event?.type || null;
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'upcoming': return '#059669';
      case 'overdue': return '#DC2626';
      case 'completed': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const upcomingEvents = reminderEvents
    .filter(event => new Date(event.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 5);

  const selectedEvents = useMemo(() => {
    if (!selectedDateStr) return [];
    return reminderEvents.filter(event => event.date === selectedDateStr);
  }, [reminderEvents, selectedDateStr]);

  const handleDayPress = (day: number) => {
    if (!day) return;
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    setSelectedDateStr(prev => prev === dateStr ? null : dateStr);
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

        {/* Calendar Grid */}
        <View style={styles.calendar}>
          {/* Day headers */}
          <View style={styles.dayHeaders}>
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => (
              <Text key={day} style={styles.dayHeader}>{day}</Text>
            ))}
          </View>

          {/* Calendar days */}
          <View style={styles.daysGrid}>
            {getDaysInMonth(currentDate).map((day, index) => {
              const eventType = getEventType(day);
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayCell,
                    hasEvent(day) && styles.dayWithEvent,
                    hasEvent(day) && { backgroundColor: `${getEventColor(eventType)}20` },
                    day && selectedDateStr === `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}` && styles.daySelected
                  ]}
                  disabled={!day}
                  onPress={() => handleDayPress(day as number)}
                >
                  {day && (
                    <>
                      <Text style={[
                        styles.dayText,
                        hasEvent(day) && { color: getEventColor(eventType), fontWeight: '600' }
                      ]}>
                        {day}
                      </Text>
                      {hasEvent(day) && (
                        <View style={[
                          styles.eventDot,
                          { backgroundColor: getEventColor(eventType) }
                        ]} />
                      )}
                    </>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Legend */}
        <View style={styles.legend}>
          <Text style={styles.legendTitle}>Legend</Text>
          <View style={styles.legendItems}>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#059669' }]} />
              <Text style={styles.legendText}>Upcoming</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
              <Text style={styles.legendText}>Overdue</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#6B7280' }]} />
              <Text style={styles.legendText}>Completed</Text>
            </View>
          </View>
        </View>

        {/* Selected Events */}
        {selectedDateStr && (
          <View style={styles.upcomingSection}>
            <Text style={styles.upcomingTitle}>Events for {new Date(selectedDateStr).toLocaleDateString()}</Text>
            {selectedEvents.length === 0 ? (
              <Text style={styles.noEventsText}>No events scheduled on this day.</Text>
            ) : (
              selectedEvents.map((event) => (
                <TouchableOpacity key={event.id} style={styles.eventItem} onPress={() => router.push(`/reminder-details?id=${event.id}`)}>
                  <View style={styles.eventIcon}>
                    <Bell size={16} color={getEventColor(event.type)} />
                  </View>
                  <View style={styles.eventContent}>
                    <View style={styles.eventHeader}>
                      <Text style={styles.eventTitle}>{event.title}</Text>
                      <View style={[
                        styles.priorityBadge,
                        { backgroundColor: event.priority === 'high' ? '#FEE2E2' : event.priority === 'medium' ? '#FEF3E2' : '#F0FDF4' }
                      ]}>
                        <Text style={[
                          styles.priorityText,
                          { color: event.priority === 'high' ? '#DC2626' : event.priority === 'medium' ? '#EA580C' : '#059669' }
                        ]}>
                          {event.priority}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.eventDate}>
                      <Clock size={12} color="#6B7280" />
                      <Text style={styles.eventDateText}>
                        {new Date(event.date).toLocaleDateString()}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* Upcoming Events */}
        {!selectedDateStr && (
          <View style={styles.upcomingSection}>
            <Text style={styles.upcomingTitle}>Upcoming Reminders</Text>
            {upcomingEvents.map((event) => (
              <TouchableOpacity key={event.id} style={styles.eventItem} onPress={() => router.push(`/reminder-details?id=${event.id}`)}>
                <View style={styles.eventIcon}>
                  <Bell size={16} color={getEventColor(event.type)} />
                </View>
                <View style={styles.eventContent}>
                  <View style={styles.eventHeader}>
                    <Text style={styles.eventTitle}>{event.title}</Text>
                    <View style={[
                      styles.priorityBadge,
                      { backgroundColor: event.priority === 'high' ? '#FEE2E2' : event.priority === 'medium' ? '#FEF3E2' : '#F0FDF4' }
                    ]}>
                      <Text style={[
                        styles.priorityText,
                        { color: event.priority === 'high' ? '#DC2626' : event.priority === 'medium' ? '#EA580C' : '#059669' }
                      ]}>
                        {event.priority}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.eventDate}>
                    <Clock size={12} color="#6B7280" />
                    <Text style={styles.eventDateText}>
                      {new Date(event.date).toLocaleDateString()}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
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
    marginBottom: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  navButton: {
    padding: 8,
  },
  monthYear: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  calendar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  dayHeaders: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  dayHeader: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    paddingVertical: 8,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderRadius: 8,
    marginBottom: 4,
  },
  dayWithEvent: {
    borderRadius: 8,
  },
  daySelected: {
    borderWidth: 2,
    borderColor: '#2563EB',
  },
  dayText: {
    fontSize: 14,
    color: '#1F2937',
  },
  eventDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    position: 'absolute',
    bottom: 4,
  },
  legend: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  legendTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  legendItems: {
    flexDirection: 'row',
    justifyContent: 'space-around',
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
    fontSize: 12,
    color: '#6B7280',
  },
  upcomingSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  upcomingTitle: {
    fontSize: 16,
    fontWeight: '600',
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
  eventItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  eventIcon: {
    width: 32,
    height: 32,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  eventContent: {
    flex: 1,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    flex: 1,
  },
  priorityBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  eventDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  eventDateText: {
    fontSize: 12,
    color: '#6B7280',
  },
});