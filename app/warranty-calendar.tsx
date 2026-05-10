import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Image,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, ChevronLeft, ChevronRight, Calendar, Package, MoreHorizontal } from 'lucide-react-native';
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
  const [expiringThreshold, setExpiringThreshold] = useState(7);
  const [showThresholdModal, setShowThresholdModal] = useState(false);
  const [tempThreshold, setTempThreshold] = useState('7');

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
    if (daysLeft < expiringThreshold) return 'expiring';
    return 'active';
  };

  const handleToggleThreshold = () => {
    setTempThreshold(expiringThreshold.toString());
    setShowThresholdModal(true);
  };

  const applyThreshold = () => {
    const val = parseInt(tempThreshold);
    if (!isNaN(val) && val > 0) {
      setExpiringThreshold(val);
    }
    setShowThresholdModal(false);
  };

  const getStatusColor = (date: string) => {
    const type = getTypeFromExpiry(date);
    return getEventColor(type);
  };
  
  const getStatusText = (date: string) => {
    const type = getTypeFromExpiry(date);
    switch (type) {
      case 'expiring': return 'Expiring Soon';
      case 'expired': return 'Expired';
      default: return 'Active';
    }
  };

  const getWarrantyPreviewImage = (warranty: any) => {
    const imageDoc = warranty?.documents?.find((doc: any) => doc.document_type?.includes('image'));
    return imageDoc?.file_url || null;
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
          provider: w.provider || 'Warranty',
          originalWarranty: w,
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

        {/* Minimalist Legend & Settings */}
        <View style={styles.minimalLegend}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#059669' }]} />
            <Text style={styles.legendText}>Active</Text>
          </View>
          <TouchableOpacity style={styles.legendItem} onPress={handleToggleThreshold}>
            <View style={[styles.legendDot, { backgroundColor: '#EA580C' }]} />
            <Text style={styles.legendTextClickable}>Expiring (&lt; {expiringThreshold}d)</Text>
          </TouchableOpacity>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: '#DC2626' }]} />
            <Text style={styles.legendText}>Expired</Text>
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
              <Text style={styles.modalTitle}>Set "Expiring Soon" Threshold</Text>
              <Text style={styles.modalDesc}>How many days before expiration should a warranty be marked as "Expiring Soon"?</Text>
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
            <Text style={styles.upcomingTitle}>Warranties for {new Date(selectedDateStr).toLocaleDateString()}</Text>
            {selectedEvents.length === 0 ? (
              <Text style={styles.noEventsText}>No events for this date</Text>
            ) : (
              selectedEvents.map((warranty) => (
                <TouchableOpacity
                  key={warranty.id}
                  style={styles.warrantyCard}
                  onPress={() => router.push(`/warranty-details?id=${warranty.id}`)}
                >
                  {getWarrantyPreviewImage(warranty.originalWarranty) ? (
                    <Image source={{ uri: getWarrantyPreviewImage(warranty.originalWarranty) as string }} style={styles.warrantyPreviewImage} />
                  ) : (
                    <View style={styles.warrantyIcon}>
                      <Package size={24} color="#6B7280" />
                    </View>
                  )}
                  <View style={styles.warrantyInfo}>
                    <View style={styles.warrantyHeader}>
                      <Text style={styles.warrantyName} numberOfLines={1}>{warranty.title}</Text>
                      <TouchableOpacity style={styles.moreButton} onPress={() => router.push(`/add-warranty?mode=edit&id=${warranty.id}`)}>
                        <MoreHorizontal size={20} color="#9CA3AF" />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.warrantyBrand}>{warranty.provider}</Text>
                    <View style={styles.warrantyFooter}>
                      <Text style={styles.warrantyExpiry}>
                        Expires: {new Date(warranty.date).toLocaleDateString()}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: `${getEventColor(warranty.type)}15` }]}>
                        <Text style={[styles.statusText, { color: getEventColor(warranty.type) }]}>
                          {warranty.type === 'expiring' ? 'Expiring Soon' : warranty.type === 'expired' ? 'Expired' : 'Active'}
                        </Text>
                      </View>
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
            <Text style={styles.upcomingTitle}>Upcoming Warranties</Text>
            {upcomingEvents.map((warranty) => (
              <TouchableOpacity
                key={warranty.id}
                style={styles.warrantyCard}
                onPress={() => router.push(`/warranty-details?id=${warranty.id}`)}
              >
                {getWarrantyPreviewImage(warranty.originalWarranty) ? (
                  <Image source={{ uri: getWarrantyPreviewImage(warranty.originalWarranty) as string }} style={styles.warrantyPreviewImage} />
                ) : (
                  <View style={styles.warrantyIcon}>
                    <Package size={24} color="#6B7280" />
                  </View>
                )}
                <View style={styles.warrantyInfo}>
                  <View style={styles.warrantyHeader}>
                    <Text style={styles.warrantyName} numberOfLines={1}>{warranty.title}</Text>
                    <TouchableOpacity style={styles.moreButton} onPress={() => router.push(`/add-warranty?mode=edit&id=${warranty.id}`)}>
                      <MoreHorizontal size={20} color="#9CA3AF" />
                    </TouchableOpacity>
                  </View>
                  <Text style={styles.warrantyBrand}>{warranty.provider}</Text>
                  <View style={styles.warrantyFooter}>
                    <Text style={styles.warrantyExpiry}>
                      Expires: {new Date(warranty.date).toLocaleDateString()}
                    </Text>
                    <View style={[styles.statusBadge, { backgroundColor: `${getEventColor(warranty.type)}15` }]}>
                      <Text style={[styles.statusText, { color: getEventColor(warranty.type) }]}>
                        {warranty.type === 'expiring' ? 'Expiring Soon' : warranty.type === 'expired' ? 'Expired' : 'Active'}
                      </Text>
                    </View>
                  </View>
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
    marginBottom: 16,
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
    color: '#1F2937',
    paddingVertical: 8,
  },
  weekendHeader: {
    color: '#1F2937',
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
  minimalLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
    marginBottom: 24,
    paddingHorizontal: 16,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  legendTextClickable: {
    fontSize: 13,
    color: '#EA580C',
    fontWeight: '600',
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
  warrantyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 12,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F3F4F6',
  },
  warrantyIcon: {
    width: 64,
    height: 64,
    borderRadius: 12,
    marginRight: 16,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  warrantyPreviewImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    marginRight: 16,
  },
  warrantyInfo: {
    flex: 1,
    minHeight: 64,
    justifyContent: 'space-between',
  },
  warrantyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  warrantyName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  moreButton: {
    padding: 4,
    marginLeft: 8,
  },
  warrantyBrand: {
    fontSize: 14,
    color: '#6B7280',
  },
  warrantyFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  warrantyExpiry: {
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
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    width: '85%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 5,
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
    marginBottom: 16,
    lineHeight: 20,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 24,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  modalCancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  modalCancelText: {
    fontSize: 15,
    color: '#6B7280',
    fontWeight: '600',
  },
  modalApplyBtn: {
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 20,
  },
  modalApplyText: {
    fontSize: 15,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});