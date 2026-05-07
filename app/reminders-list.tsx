import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Search, Filter, Bell, MoveVertical as MoreVertical, Clock, Calendar } from 'lucide-react-native';
import { useFocusEffect } from 'expo-router';
import { RemindersService, getReminderCategoryName } from '@/src/services/reminders';

export default function RemindersListScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [reminders, setReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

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

  const handleBack = () => {
    router.back();
  };

  const handleReminderPress = (reminderId: string) => {
    router.push(`/reminder-details?id=${reminderId}`);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'upcoming': return '#059669';
      case 'overdue': return '#DC2626';
      case 'completed': return '#6B7280';
      default: return '#6B7280';
    }
  };

  const filteredReminders = reminders.filter(reminder => {
    const title = reminder.metadata?.title || '';
    const category = getReminderCategoryName(reminder.metadata?.category);
    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || reminder.status === selectedFilter;
    return matchesSearch && matchesFilter;
  });

  const sortedReminders = filteredReminders.sort((a, b) => {
    // Sort by status first (overdue first), then by date
    if (a.status === 'overdue' && b.status !== 'overdue') return -1;
    if (b.status === 'overdue' && a.status !== 'overdue') return 1;
    return new Date(a.reminder_date).getTime() - new Date(b.reminder_date).getTime();
  });

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>All Reminders</Text>
        <TouchableOpacity style={styles.filterButton}>
          <Filter size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color="#6B7280" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search reminders..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <View style={styles.filterTabs}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabsContent}>
          {['all', 'upcoming', 'overdue', 'completed'].map((filter) => (
            <TouchableOpacity
              key={filter}
              style={[
                styles.filterTab,
                selectedFilter === filter && styles.filterTabActive
              ]}
              onPress={() => setSelectedFilter(filter)}
            >
              <Text style={[
                styles.filterTabText,
                selectedFilter === filter && styles.filterTabTextActive
              ]}>
                {filter.charAt(0).toUpperCase() + filter.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {!loading && (
          <Text style={styles.resultsText}>
            {filteredReminders.length} reminders found
          </Text>
        )}

        {!loading && sortedReminders.map((reminder) => (
          <TouchableOpacity
            key={reminder.id}
            style={[
              styles.reminderCard,
              reminder.status === 'overdue' && styles.overdueCard
            ]}
            onPress={() => handleReminderPress(reminder.id)}
          >
            <View style={styles.reminderIcon}>
              <Bell size={20} color={getStatusColor(reminder.status)} />
            </View>
            <View style={styles.reminderInfo}>
              <View style={styles.reminderHeader}>
                <Text style={styles.reminderTitle}>{reminder.metadata?.title || 'Reminder'}</Text>
                <TouchableOpacity style={styles.moreButton}>
                  <MoreVertical size={16} color="#6B7280" />
                </TouchableOpacity>
              </View>
              <Text style={styles.reminderCategory}>{getReminderCategoryName(reminder.metadata?.category)}</Text>
              
              <View style={styles.reminderMeta}>
                <View style={styles.metaItem}>
                  <Calendar size={12} color="#6B7280" />
                  <Text style={styles.metaText}>
                    {new Date(reminder.reminder_date).toLocaleDateString()}
                  </Text>
                </View>
                {reminder.metadata?.reminderTime && (
                  <View style={styles.metaItem}>
                    <Clock size={12} color="#6B7280" />
                    <Text style={styles.metaText}>{reminder.metadata?.reminderTime}</Text>
                  </View>
                )}
              </View>

              <View style={styles.reminderFooter}>
                <View style={[
                  styles.statusBadge,
                  { backgroundColor: `${getStatusColor(reminder.status)}20` }
                ]}>
                  <Text style={[
                    styles.statusText,
                    { color: getStatusColor(reminder.status) }
                  ]}>
                    {reminder.status.charAt(0).toUpperCase() + reminder.status.slice(1)}
                  </Text>
                </View>
                <View style={styles.priorityBadge}>
                  <Text style={styles.priorityText}>
                    {reminder.metadata?.isRecurring ? 'Recurring' : 'One Time'}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {!loading && filteredReminders.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>No reminders found</Text>
            <Text style={styles.emptyStateText}>
              Try adjusting your search or filter criteria
            </Text>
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
  filterButton: {
    padding: 8,
  },
  searchContainer: {
    paddingHorizontal: 20,
    marginBottom: 16,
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
  filterTabs: {
    marginBottom: 16,
  },
  filterTabsContent: {
    paddingHorizontal: 20,
    gap: 8,
  },
  filterTab: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterTabActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  filterTabText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  resultsText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  reminderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  overdueCard: {
    borderLeftWidth: 4,
    borderLeftColor: '#DC2626',
  },
  reminderIcon: {
    width: 40,
    height: 40,
    backgroundColor: '#F3F4F6',
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  reminderInfo: {
    flex: 1,
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  reminderTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  moreButton: {
    padding: 4,
  },
  reminderCategory: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  reminderMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontSize: 12,
    color: '#6B7280',
  },
  reminderFooter: {
    flexDirection: 'row',
    gap: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  priorityBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#EEF2FF',
  },
  priorityText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#4338CA',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
});