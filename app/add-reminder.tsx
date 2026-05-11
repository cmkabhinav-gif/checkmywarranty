import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Calendar, Clock, AlignLeft, Tag, Plus, X } from 'lucide-react-native';
import { ReminderCategories, RemindersService, getReminderCategoryName } from '@/src/services/reminders';
import { NotificationService } from '@/src/services/notifications';
import { CalendarSyncService } from '@/src/services/calendar';
import { SyncService } from '@/src/services/sync';
import DateTimePicker from '@react-native-community/datetimepicker';

interface ReminderInstance {
  beforeValue: number;
  beforeUnit: 'hours' | 'days' | 'weeks';
}

export default function AddReminderScreen() {
  const { category, id, mode } = useLocalSearchParams();
  const isEditMode = mode === 'edit' && typeof id === 'string';

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [reminderDate, setReminderDate] = useState('');
  const [reminderTime, setReminderTime] = useState('');
  const [description, setDescription] = useState('');
  const [tags, setTags] = useState('');
  const [isLoadingReminder, setIsLoadingReminder] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>((category as string) || 'other');
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringInterval, setRecurringInterval] = useState('monthly');
  const [hasSnooze, setHasSnooze] = useState(false);
  const [snoozeValue, setSnoozeValue] = useState(15);
  const [snoozeUnit, setSnoozeUnit] = useState<'hours' | 'days' | 'weeks'>('hours');
  const [syncToCalendar, setSyncToCalendar] = useState(false);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [reminderInstances, setReminderInstances] = useState<ReminderInstance[]>([
    { beforeValue: 1, beforeUnit: 'days' }
  ]);

  const addReminderInstance = () => {
    setReminderInstances([...reminderInstances, { beforeValue: 1, beforeUnit: 'days' }]);
  };

  const removeReminderInstance = (index: number) => {
    if (reminderInstances.length > 1) {
      setReminderInstances(reminderInstances.filter((_, i) => i !== index));
    }
  };

  const updateReminderInstance = (index: number, field: keyof ReminderInstance, value: any) => {
    const updated = [...reminderInstances];
    updated[index] = { ...updated[index], [field]: value };
    setReminderInstances(updated);
  };

  useEffect(() => {
    if (!isEditMode || !id) return;
    const loadReminder = async () => {
      setIsLoadingReminder(true);
      const { data, error } = await RemindersService.getReminderById(id as string);
      setIsLoadingReminder(false);
      if (error || !data) {
        Alert.alert('Error', 'Could not load reminder for editing');
        router.back();
        return;
      }

      setTitle(data.metadata.title || '');
      setSubtitle(data.metadata.subtitle || '');
      setSelectedCategory(data.metadata.category || 'other');
      setReminderDate(data.reminder_date.slice(0, 10));
      setReminderTime(data.metadata.reminderTime || data.reminder_date.slice(11, 16));
      setTags((data.metadata.tags || []).join(', '));
      setIsRecurring(Boolean(data.metadata.isRecurring));
      setRecurringInterval(data.metadata.recurringInterval || 'monthly');
      setHasSnooze(Boolean(data.metadata.hasSnooze));
      setSnoozeValue(data.metadata.snoozeValue || 15);
      setSnoozeUnit(data.metadata.snoozeUnit || 'hours');
      setReminderInstances(data.metadata.reminderInstances || [{ beforeValue: 1, beforeUnit: 'days' }]);
    };
    loadReminder();
  }, [id, isEditMode]);

  const handleSave = async () => {
    if (!title || !reminderDate) {
      Alert.alert('Error', 'Please fill in the title and reminder date');
      return;
    }

    const isOnline = await SyncService.isOnline();

    if (!isOnline && !isEditMode) {
      await SyncService.addToQueue('ADD_REMINDER', {
        date: reminderDate,
        time: reminderTime,
        metadata: {
          title,
          subtitle,
          category: selectedCategory,
          reminderTime,
          description,
          tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
          isRecurring,
          recurringInterval: recurringInterval as 'weekly' | 'monthly' | 'yearly',
          hasSnooze,
          snoozeValue,
          snoozeUnit,
          reminderInstances,
        },
      });
      Alert.alert('Offline', 'You are offline. Reminder saved locally and will sync when internet is available.', [
        { text: 'OK', onPress: () => router.push('/(tabs)/reminders') },
      ]);
      return;
    }

    const { error } = await RemindersService.saveReminder({
      id: isEditMode ? (id as string) : undefined,
      date: reminderDate,
      time: reminderTime,
      metadata: {
        title,
        subtitle,
        category: selectedCategory,
        reminderTime,
        description,
        tags: tags.split(',').map((t) => t.trim()).filter(Boolean),
        isRecurring,
        recurringInterval: recurringInterval as 'weekly' | 'monthly' | 'yearly',
        hasSnooze,
        snoozeValue,
        snoozeUnit,
        reminderInstances,
      },
    });

    if (error) {
      Alert.alert('Error', error.message || 'Failed to save reminder');
      return;
    }

    await NotificationService.sendImmediateNotification(
      'Reminder Set Successfully',
      `Your reminder for "${title}" has been saved.`,
      { type: 'confirmation' }
    );

    if (syncToCalendar) {
      const calendarNotes = [
        `📋 Reminder: ${title}`,
        subtitle ? `ℹ️ ${subtitle}` : '',
        description ? `📝 ${description}` : '',
        `📅 Date: ${reminderDate}`,
        reminderTime ? `⏰ Time: ${reminderTime}` : '',
        `🏷️ Category: ${getCategoryName()}`,
        tags ? `🔖 Tags: ${tags}` : '',
        '',
        'Saved by Check My Warranty App',
      ].filter(Boolean).join('\n');

      await CalendarSyncService.syncToCalendar(
        `✓ CMW: ${title}`,
        reminderDate,
        calendarNotes
      );
    }

    Alert.alert('Success', isEditMode ? 'Reminder updated successfully!' : 'Reminder created successfully!', [
      { text: 'OK', onPress: () => router.push('/(tabs)/reminders') },
    ]);
  };

  const getCategoryName = () => {
    return getReminderCategoryName(selectedCategory);
  };

  if (isLoadingReminder) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.title}>Loading...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Add Reminder</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.keyboardAvoidingContent}>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryTabs}>
            {ReminderCategories.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.categoryTab, selectedCategory === item.id && styles.categoryTabActive]}
                onPress={() => setSelectedCategory(item.id)}
              >
                <Text style={[styles.categoryTabText, selectedCategory === item.id && styles.categoryTabTextActive]}>
                  {item.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
          <Text style={styles.categoryValue}>{getCategoryName()}</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Title *</Text>
            <View style={styles.inputContainer}>
              <AlignLeft size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter reminder title"
                value={title}
                onChangeText={setTitle}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Subtitle (Optional)</Text>
            <View style={styles.inputContainer}>
              <AlignLeft size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Additional details"
                value={subtitle}
                onChangeText={setSubtitle}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Date *</Text>
              <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.inputContainer}>
                <Calendar size={20} color="#6B7280" style={styles.inputIcon} />
                <Text style={[styles.input, { color: reminderDate ? '#1F2937' : '#9CA3AF' }]}>
                  {reminderDate || 'YYYY-MM-DD'}
                </Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={reminderDate ? new Date(reminderDate) : new Date()}
                  mode="date"
                  display="default"
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (selectedDate) setReminderDate(selectedDate.toISOString().split('T')[0]);
                  }}
                />
              )}
            </View>

            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Time (Optional)</Text>
              <TouchableOpacity onPress={() => setShowTimePicker(true)} style={styles.inputContainer}>
                <Clock size={20} color="#6B7280" style={styles.inputIcon} />
                <Text style={[styles.input, { color: reminderTime ? '#1F2937' : '#9CA3AF' }]}>
                  {reminderTime || 'HH:MM'}
                </Text>
              </TouchableOpacity>
              {showTimePicker && (
                <DateTimePicker
                  value={reminderTime ? new Date(`2000-01-01T${reminderTime}:00`) : new Date()}
                  mode="time"
                  display="default"
                  onChange={(event, selectedDate) => {
                    setShowTimePicker(false);
                    if (selectedDate) {
                      const hours = String(selectedDate.getHours()).padStart(2, '0');
                      const minutes = String(selectedDate.getMinutes()).padStart(2, '0');
                      setReminderTime(`${hours}:${minutes}`);
                    }
                  }}
                />
              )}
            </View>
          </View>

          <View style={styles.switchContainer}>
            <Text style={styles.switchLabel}>Recurring Reminder</Text>
            <Switch
              value={isRecurring}
              onValueChange={setIsRecurring}
              trackColor={{ false: '#E5E7EB', true: '#2563EB' }}
              thumbColor={isRecurring ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>

          {isRecurring && (
            <View style={styles.recurringSection}>
              <Text style={styles.recurringLabel}>Repeat every:</Text>
              <View style={styles.recurringOptions}>
                {['weekly', 'monthly', 'yearly'].map((interval) => (
                  <TouchableOpacity
                    key={interval}
                    style={[
                      styles.recurringButton,
                      recurringInterval === interval && styles.recurringButtonActive
                    ]}
                    onPress={() => setRecurringInterval(interval)}
                  >
                    <Text style={[
                      styles.recurringButtonText,
                      recurringInterval === interval && styles.recurringButtonTextActive
                    ]}>
                      {interval.charAt(0).toUpperCase() + interval.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={styles.remindersSection}>
            <View style={styles.reminderHeader}>
              <Text style={styles.reminderTitle}>Reminder Times</Text>
              <TouchableOpacity style={styles.addButton} onPress={addReminderInstance}>
                <Plus size={20} color="#2563EB" />
                <Text style={styles.addButtonText}>Add More</Text>
              </TouchableOpacity>
            </View>

            {reminderInstances.map((instance, index) => (
              <View key={index} style={styles.reminderInstance}>
                <View style={styles.instanceHeader}>
                  <Text style={styles.instanceLabel}>Reminder {index + 1}</Text>
                  {reminderInstances.length > 1 && (
                    <TouchableOpacity onPress={() => removeReminderInstance(index)}>
                      <X size={20} color="#DC2626" />
                    </TouchableOpacity>
                  )}
                </View>

                <View style={styles.reminderRow}>
                  <Text style={styles.reminderLabel}>Remind me:</Text>
                  <TextInput
                    style={styles.reminderInput}
                    placeholder="1"
                    value={instance.beforeValue.toString()}
                    onChangeText={(value) => updateReminderInstance(index, 'beforeValue', parseInt(value) || 1)}
                    keyboardType="numeric"
                  />
                  <View style={styles.unitSelector}>
                    {['hours', 'days', 'weeks'].map((unit) => (
                      <TouchableOpacity
                        key={unit}
                        style={[
                          styles.unitButton,
                          instance.beforeUnit === unit && styles.unitButtonActive
                        ]}
                        onPress={() => updateReminderInstance(index, 'beforeUnit', unit)}
                      >
                        <Text style={[
                          styles.unitButtonText,
                          instance.beforeUnit === unit && styles.unitButtonTextActive
                        ]}>
                          {unit}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  <Text style={styles.reminderLabel}>before</Text>
                </View>
              </View>
            ))}
          </View>

          <View style={styles.switchContainer}>
            <Text style={styles.switchLabel}>Enable Snooze</Text>
            <Switch
              value={hasSnooze}
              onValueChange={setHasSnooze}
              trackColor={{ false: '#E5E7EB', true: '#2563EB' }}
              thumbColor={hasSnooze ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>

          <View style={styles.switchContainer}>
            <Text style={styles.switchLabel}>Sync to Device Calendar</Text>
            <Switch
              value={syncToCalendar}
              onValueChange={setSyncToCalendar}
              trackColor={{ false: '#E5E7EB', true: '#2563EB' }}
              thumbColor={syncToCalendar ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>

          {hasSnooze && (
            <View style={styles.snoozeSection}>
              <Text style={styles.snoozeLabel}>Default snooze duration:</Text>
              <View style={styles.snoozeRow}>
                <TextInput
                  style={styles.snoozeInput}
                  placeholder="15"
                  value={snoozeValue.toString()}
                  onChangeText={(value) => setSnoozeValue(parseInt(value) || 15)}
                  keyboardType="numeric"
                />
                <View style={styles.unitSelector}>
                  {['hours', 'days', 'weeks'].map((unit) => (
                    <TouchableOpacity
                      key={unit}
                      style={[
                        styles.unitButton,
                        snoozeUnit === unit && styles.unitButtonActive
                      ]}
                      onPress={() => setSnoozeUnit(unit as any)}
                    >
                      <Text style={[
                        styles.unitButtonText,
                        snoozeUnit === unit && styles.unitButtonTextActive
                      ]}>
                        {unit}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          )}

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Tags (Optional)</Text>
            <View style={styles.inputContainer}>
              <Tag size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Add tags separated by commas"
                value={tags}
                onChangeText={setTags}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add any additional notes..."
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.saveButton} onPress={handleSave}>
          <Text style={styles.saveButtonText}>{isEditMode ? 'Update Reminder' : 'Create Reminder'}</Text>
        </TouchableOpacity>
      </View>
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  backButton: {
    marginRight: 16,
    padding: 8,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: 120,
  },
  keyboardAvoidingContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  categoryInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  categoryLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginBottom: 4,
  },
  categoryValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 8,
  },
  categoryTabs: {
    gap: 8,
  },
  categoryTab: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  categoryTabActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  categoryTabText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  categoryTabTextActive: {
    color: '#FFFFFF',
  },
  form: {
    gap: 16,
    marginBottom: 24,
  },
  inputGroup: {
    gap: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 16,
    minHeight: 56,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1F2937',
  },
  textArea: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 16,
    minHeight: 100,
  },
  row: {
    flexDirection: 'row',
  },
  switchContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  switchLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  recurringSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  recurringLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 12,
  },
  recurringOptions: {
    flexDirection: 'row',
    gap: 8,
  },
  recurringButton: {
    flex: 1,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  recurringButtonActive: {
    backgroundColor: '#2563EB',
  },
  recurringButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  recurringButtonTextActive: {
    color: '#FFFFFF',
  },
  remindersSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  reminderTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#2563EB',
  },
  reminderInstance: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  instanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  instanceLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  reminderLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  reminderInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 8,
    fontSize: 14,
    color: '#1F2937',
    width: 50,
    textAlign: 'center',
  },
  unitSelector: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    padding: 2,
  },
  unitButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  unitButtonActive: {
    backgroundColor: '#2563EB',
  },
  unitButtonText: {
    fontSize: 12,
    color: '#6B7280',
  },
  unitButtonTextActive: {
    color: '#FFFFFF',
  },
  snoozeSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  snoozeLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
    marginBottom: 12,
  },
  snoozeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  snoozeInput: {
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 8,
    fontSize: 14,
    color: '#1F2937',
    width: 60,
    textAlign: 'center',
  },
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  saveButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});