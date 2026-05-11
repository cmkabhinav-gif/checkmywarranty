import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { router } from 'expo-router';
import { Search, FileText, Heart, Gift, Shield, Droplet, CreditCard, Briefcase, Plane, Clock, List, Calendar, MoreHorizontal, Check } from 'lucide-react-native';
import { TypewriterTextInput } from '@/src/components/TypewriterTextInput';
import { useFocusEffect } from 'expo-router';
import { ReminderCategories, RemindersService } from '@/src/services/reminders';
import { FilterChips } from '@/src/components/FilterChips';
import { SyncService } from '@/src/services/sync';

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

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function RemindersScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [reminders, setReminders] = useState<any[]>([]);

  const fetchReminders = async () => {
    const isOnline = await SyncService.isOnline();
    let dataToProcess = null;

    if (isOnline) {
      const { data } = await RemindersService.getReminders();
      if (data) {
        dataToProcess = data;
        await SyncService.cacheData('reminders', data);
      }
    } else {
      const cachedData = await SyncService.getCachedData('reminders');
      if (cachedData) {
        dataToProcess = cachedData;
      }
    }

    if (dataToProcess) {
      const mapped = dataToProcess
        .sort((a, b) => new Date(a.reminder_date).getTime() - new Date(b.reminder_date).getTime())
        .map((item) => ({
          id: item.id,
          title: item.metadata?.title || 'Reminder',
          time: new Date(item.reminder_date).toLocaleString(),
          canSnooze: true,
          type: item.metadata?.category || 'other',
          status: item.status,
        }));
      setReminders(mapped);
    }
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchReminders();
    }, [])
  );

  const filteredReminders = React.useMemo(() => {
    let filtered = reminders;

    if (filterType !== 'all') {
      filtered = filtered.filter((r) => r.status === filterType);
    }

    const query = searchQuery.trim().toLowerCase();
    if (query) {
      filtered = filtered.filter((r) => {
        return (r.title || '').toLowerCase().includes(query) || (r.type || '').toLowerCase().includes(query);
      });
    }

    return filtered.slice(0, 5); // recent 5
  }, [reminders, searchQuery, filterType]);

  const handleCategoryPress = (categoryId: string) => {
    router.push(`/add-reminder?category=${categoryId}`);
  };

  const handleReminderPress = (reminderId: string) => {
    router.push(`/reminder-details?id=${reminderId}`);
  };

  const handleSnooze = async (reminderId: string) => {
    await RemindersService.snoozeReminder(reminderId, 15);
  };

  const handleComplete = async (reminderId: string) => {
    await RemindersService.markAsCompleted(reminderId);
    fetchReminders();
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>Reminders</Text>
          <Text style={styles.subtitle}>Never miss important dates</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerButton} onPress={() => router.push('/reminders-list')}>
            <List size={24} color="#1F2937" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton} onPress={() => router.push('/reminders-calendar')}>
            <Calendar size={24} color="#1F2937" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Search size={20} color="#6B7280" style={styles.searchIcon} />
            <TypewriterTextInput
              style={styles.searchInput}
              placeholderText="Search reminders..."
              value={searchQuery}
              onChangeText={(text) => {
                LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                setSearchQuery(text);
              }}
            />
          </View>
        </View>

        {!searchQuery.trim() && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Add New Reminder</Text>
            <View style={styles.categoriesGrid}>
              {ReminderCategories.map((category) => {
                const iconMatch = categories.find((item) => item.id === category.id);
                const IconComponent = iconMatch?.icon || Gift;
                return (
                  <TouchableOpacity
                    key={category.id}
                    style={styles.categoryCard}
                    onPress={() => handleCategoryPress(category.id)}
                  >
                    <View style={[styles.categoryIcon, { backgroundColor: iconMatch?.color || '#F8FAFC' }]}>
                      <IconComponent size={20} color="#6B7280" />
                    </View>
                    <Text style={styles.categoryName}>{category.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Reminders</Text>
          <FilterChips 
            options={[
              { id: 'all', label: 'All Reminders' },
              { id: 'upcoming', label: 'Upcoming' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'completed', label: 'Completed' }
            ]} 
            selectedId={filterType} 
            onSelect={setFilterType} 
          />

          {filteredReminders.length > 0 ? (
            <ScrollView style={{ maxHeight: 312 }} nestedScrollEnabled showsVerticalScrollIndicator={true}>
              {filteredReminders.map((reminder) => {
                const iconMatch = categories.find((c) => c.id === reminder.type);
                const IconComponent = iconMatch?.icon || Gift;

                return (
                  <TouchableOpacity
                    key={reminder.id}
                    style={styles.reminderCard}
                    onPress={() => handleReminderPress(reminder.id)}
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
                        <View style={[styles.statusBadge, reminder.status === 'overdue' && { backgroundColor: '#FEE2E2' }, reminder.status === 'completed' && { backgroundColor: '#F3F4F6' }]}>
                          <Text style={[styles.statusText, reminder.status === 'overdue' && { color: '#DC2626' }, reminder.status === 'completed' && { color: '#6B7280' }]}>{reminder.status.charAt(0).toUpperCase() + reminder.status.slice(1)}</Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          ) : (
            <Text style={styles.subtitle}>No reminders match your search.</Text>
          )}
        </View>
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
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 16,
  },
  headerLeft: {
    flex: 1,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 8,
  },
  headerButton: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  searchContainer: {
    marginBottom: 24,
  },
  searchInputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    height: 48,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCard: {
    width: '30%',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1F2937',
    textAlign: 'center',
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
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0284C7',
  },
});