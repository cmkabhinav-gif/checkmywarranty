import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Share, CreditCard as Edit, Calendar, Clock, Bell, Tag } from 'lucide-react-native';
import { RemindersService, getReminderCategoryName } from '@/src/services/reminders';

export default function ReminderDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [reminder, setReminder] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    const fetchReminder = async () => {
      setLoading(true);
      const { data, error } = await RemindersService.getReminderById(id as string);
      if (!error && data) setReminder(data);
      else {
        Alert.alert('Error', 'Could not load reminder details.');
        router.back();
      }
      setLoading(false);
    };
    fetchReminder();
  }, [id]);

  const handleBack = () => {
    router.back();
  };

  const handleShare = () => {
    if (!reminder) return;
    Alert.alert(
      'Reminder Info',
      `${reminder.metadata?.title}\nDue: ${new Date(reminder.reminder_date).toLocaleString()}`
    );
  };

  const handleEdit = () => {
    router.push(`/add-reminder?mode=edit&id=${id}&category=${reminder?.metadata?.category || 'other'}`);
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Reminder',
      'Are you sure you want to delete this reminder?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await RemindersService.deleteReminder(id as string);
            if (error) Alert.alert('Error', error.message || 'Delete failed');
            else router.replace('/(tabs)/reminders');
          },
        }
      ]
    );
  };

  const handleSnooze = () => {
    Alert.alert(
      'Snooze Reminder',
      'How long would you like to snooze this reminder?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '15 minutes',
          onPress: async () => {
            const { error } = await RemindersService.snoozeReminder(id as string, 15);
            Alert.alert(error ? 'Error' : 'Snoozed', error ? error.message : 'Reminder snoozed for 15 minutes');
          },
        },
        {
          text: '1 hour',
          onPress: async () => {
            const { error } = await RemindersService.snoozeReminder(id as string, 60);
            Alert.alert(error ? 'Error' : 'Snoozed', error ? error.message : 'Reminder snoozed for 1 hour');
          },
        },
        {
          text: '1 day',
          onPress: async () => {
            const { error } = await RemindersService.snoozeReminder(id as string, 1440);
            Alert.alert(error ? 'Error' : 'Snoozed', error ? error.message : 'Reminder snoozed for 1 day');
          },
        },
      ]
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'upcoming': return '#059669';
      case 'overdue': return '#DC2626';
      case 'completed': return '#6B7280';
      default: return '#6B7280';
    }
  };

  if (loading || !reminder) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={[styles.scrollContent, { justifyContent: 'center', alignItems: 'center', flex: 1 }]}>
          <Text>Loading reminder...</Text>
        </View>
      </SafeAreaView>
    );
  }

  const reminderBefore = reminder.metadata?.reminderInstances?.[0]
    ? `${reminder.metadata.reminderInstances[0].beforeValue} ${reminder.metadata.reminderInstances[0].beforeUnit}`
    : '1 day';

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Reminder Details</Text>
        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
          <Share size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.reminderCard}>
          <View style={styles.reminderIcon}>
            <Bell size={48} color="#2563EB" />
          </View>
          <Text style={styles.reminderTitle}>{reminder.metadata?.title || 'Reminder'}</Text>
          {reminder.metadata?.subtitle && (
            <Text style={styles.reminderSubtitle}>{reminder.metadata.subtitle}</Text>
          )}
          <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(reminder.status)}20` }]}>
            <Text style={[styles.statusText, { color: getStatusColor(reminder.status) }]}>
              {reminder.status.charAt(0).toUpperCase() + reminder.status.slice(1)}
            </Text>
          </View>
        </View>

        <View style={styles.detailsSection}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Calendar size={20} color="#6B7280" />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Due Date</Text>
                <Text style={styles.detailValue}>
                  {new Date(reminder.reminder_date).toLocaleDateString()}
                </Text>
              </View>
            </View>
          </View>

          {reminder.metadata?.reminderTime && (
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Clock size={20} color="#6B7280" />
                <View style={styles.detailText}>
                  <Text style={styles.detailLabel}>Due Time</Text>
                  <Text style={styles.detailValue}>{reminder.metadata.reminderTime}</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Bell size={20} color="#6B7280" />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Reminder</Text>
                <Text style={styles.detailValue}>{reminderBefore} before</Text>
              </View>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Tag size={20} color="#6B7280" />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Category</Text>
                <Text style={styles.detailValue}>{getReminderCategoryName(reminder.metadata?.category)}</Text>
              </View>
            </View>
          </View>

          {(reminder.metadata?.tags || []).length > 0 && (
            <View style={styles.detailRow}>
              <View style={styles.detailItem}>
                <Tag size={20} color="#6B7280" />
                <View style={styles.detailText}>
                  <Text style={styles.detailLabel}>Tags</Text>
                  <View style={styles.tagsContainer}>
                    {(reminder.metadata?.tags || []).map((tag: string, index: number) => (
                      <View key={index} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              </View>
            </View>
          )}
        </View>

        {reminder.metadata?.description && (
          <View style={styles.descriptionSection}>
            <Text style={styles.descriptionTitle}>Description</Text>
            <Text style={styles.descriptionText}>{reminder.metadata.description}</Text>
          </View>
        )}

        <View style={styles.actionsSection}>
          {reminder.status === 'upcoming' && (
            <TouchableOpacity style={styles.snoozeButton} onPress={handleSnooze}>
              <Clock size={20} color="#EA580C" />
              <Text style={styles.snoozeButtonText}>Snooze Reminder</Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.editButton} onPress={handleEdit}>
            <Edit size={20} color="#2563EB" />
            <Text style={styles.editButtonText}>Edit Reminder</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <Text style={styles.deleteButtonText}>Delete Reminder</Text>
          </TouchableOpacity>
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
  shareButton: {
    padding: 8,
  },
  scrollContent: {
    padding: 20,
  },
  reminderCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    marginBottom: 24,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  reminderIcon: {
    width: 80,
    height: 80,
    backgroundColor: '#EBF4FF',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  reminderTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  reminderSubtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 16,
    textAlign: 'center',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailsSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailRow: {
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  detailText: {
    marginLeft: 12,
    flex: 1,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  tag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  tagText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  descriptionSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  descriptionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  descriptionText: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
  },
  actionsSection: {
    gap: 12,
  },
  snoozeButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#EA580C',
  },
  snoozeButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EA580C',
  },
  editButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#2563EB',
  },
  editButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2563EB',
  },
  deleteButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#DC2626',
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
});