import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, ChevronLeft, ChevronRight, Calendar } from 'lucide-react-native';
import { WarrantiesService } from '@/src/services/warranties';

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export default function WarrantyCalendarScreen() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [warranties, setWarranties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDateStr, setSelectedDateStr] = useState<string | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      const fetchWarranties = async () => {
        setLoading(true);
        const { data } = await WarrantiesService.getWarranties();
        setWarranties(data || []);
        setLoading(false);
      };
      fetchWarranties();
    }, [])
  );
  const getTypeFromExpiry = (date: string) => {
    const today = new Date();
    const expiry = new Date(date);
    const daysLeft = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
    if (daysLeft < 0) return 'expired';
    if (daysLeft < 30) return 'expiring';
    return 'active';
  };

  const warrantyEvents = useMemo(
    () =>
      warranties
        .filter((w) => Boolean(w.expiry_date))
        .map((w) => ({
          date: w.expiry_date,
          title: w.title,
          type: getTypeFromExpiry(w.expiry_date),
          id: w.id,
        })),
    [warranties]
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
    return warrantyEvents.some(event => event.date === dateStr);
  };

  const getEventType = (day: number) => {
    if (!day) return null;
    const dateStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const event = warrantyEvents.find(event => event.date === dateStr);
    return event?.type || null;
  };

  const getEventColor = (type: string) => {
    switch (type) {
      case 'expiring': return '#EA580C';
      case 'active': return '#059669';
      case 'expired': return '#DC2626';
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

  const upcomingEvents = warrantyEvents
    .filter(event => new Date(event.date) >= new Date())
    .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    .slice(0, 8);

  const selectedEvents = useMemo(() => {
    if (!selectedDateStr) return [];
    return warrantyEvents.filter(event => event.date === selectedDateStr);
  }, [warrantyEvents, selectedDateStr]);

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
        <Text style={styles.title}>Warranty Calendar</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <ActivityIndicator size="large" color="#1F2937" style={{ marginTop: 20 }} />
        ) : (
          <>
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
              const eventType = getEventType(day);
              return (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.dayCell,
                    hasEvent(day) && styles.dayWithEvent,
                    hasEvent(day) && { backgroundColor: `${getEventColor(eventType)}20` },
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
                        hasEvent(day) && { color: getEventColor(eventType), fontWeight: '600' },
                        isToday(day) && styles.todayText,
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
              <Text style={styles.legendText}>Active</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#EA580C' }]} />
              <Text style={styles.legendText}>Expiring Soon</Text>
            </View>
            <View style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
              <Text style={styles.legendText}>Expired</Text>
            </View>
          </View>
        </View>

        {/* Selected Events */}
        {selectedDateStr && (
          <View style={styles.upcomingSection}>
            <Text style={styles.upcomingTitle}>Warranties for {new Date(selectedDateStr).toLocaleDateString()}</Text>
            {selectedEvents.length === 0 ? (
              <Text style={styles.noEventsText}>No events for this date</Text>
            ) : (
              selectedEvents.map((event) => (
                <TouchableOpacity
                  key={event.id}
                  style={styles.eventItem}
                  onPress={() => router.push(`/warranty-details?id=${event.id}`)}
                >
                  <View style={styles.eventDate}>
                    <Calendar size={16} color="#6B7280" />
                    <Text style={styles.eventDateText}>
                      {new Date(event.date).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text style={styles.eventTitle}>{event.title}</Text>
                  <View style={[
                    styles.eventTypeBadge,
                    { backgroundColor: `${getEventColor(event.type)}20` }
                  ]}>
                    <Text style={[
                      styles.eventTypeText,
                      { color: getEventColor(event.type) }
                    ]}>
                      {event.type}
                    </Text>
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        )}

        {/* Upcoming Events */}
        {!selectedDateStr && (
          <View style={styles.upcomingSection}>
            <Text style={styles.upcomingTitle}>Upcoming Warranties</Text>
            {upcomingEvents.map((event) => (
              <TouchableOpacity
                key={event.id}
                style={styles.eventItem}
                onPress={() => router.push(`/warranty-details?id=${event.id}`)}
              >
                <View style={styles.eventDate}>
                  <Calendar size={16} color="#6B7280" />
                  <Text style={styles.eventDateText}>
                    {new Date(event.date).toLocaleDateString()}
                  </Text>
                </View>
                <Text style={styles.eventTitle}>{event.title}</Text>
                <View style={[
                  styles.eventTypeBadge,
                  { backgroundColor: `${getEventColor(event.type)}20` }
                ]}>
                  <Text style={[
                    styles.eventTypeText,
                    { color: getEventColor(event.type) }
                  ]}>
                    {event.type}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
            {upcomingEvents.length === 0 && (
              <Text style={styles.legendText}>No upcoming warranties found.</Text>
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
    marginBottom: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
  },
  navButton: {
    padding: 8,
  },
  monthYear: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1D4ED8',
  },
  calendar: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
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
    color: '#6366F1',
    paddingVertical: 8,
  },
  weekendHeader: {
    color: '#EC4899',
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
  todayCell: {
    borderWidth: 1,
    borderColor: '#3B82F6',
    backgroundColor: '#DBEAFE',
  },
  daySelected: {
    borderWidth: 2,
    borderColor: '#2563EB',
  },
  dayText: {
    fontSize: 14,
    color: '#1F2937',
  },
  todayText: {
    color: '#1D4ED8',
    fontWeight: '700',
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
    shadowOpacity: 0.06,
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
    shadowOpacity: 0.06,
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
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    borderRadius: 10,
    paddingHorizontal: 6,
  },
  eventDate: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  eventDateText: {
    fontSize: 12,
    color: '#6B7280',
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 6,
  },
  eventTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  eventTypeText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});