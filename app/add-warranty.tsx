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
import { ArrowLeft, Camera, Upload, Package, User, Calendar, DollarSign, Plus, X } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { WarrantiesService, DocumentUpload } from '@/src/services/warranties';
import { CalendarSyncService } from '@/src/services/calendar';
import { SyncService } from '@/src/services/sync';

interface Service {
  name: string;
  date: string;
  reminderBefore: number;
  reminderUnit: 'hours' | 'days' | 'weeks';
}

export default function AddWarrantyScreen() {
  const { category, id, mode, updateImage } = useLocalSearchParams();
  const isEditMode = mode === 'edit' && typeof id === 'string';
  const categoryOptions = [
    'electronics',
    'automotive',
    'furniture',
    'appliances',
    'fitness',
    'tools',
    'jewelry',
    'sports',
    'other',
  ] as const;

  const getInitialStep = () => {
    if (!isEditMode) return 1;
    if (updateImage === 'yes') return 1;
    if (updateImage === 'no') return 2;
    return 2;
  };

  const [step, setStep] = useState(getInitialStep); // 1: Upload, 2: Form
  const [uploadedFiles, setUploadedFiles] = useState<DocumentUpload[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingWarranty, setIsLoadingWarranty] = useState(false);
  
  // Form fields
  const [productName, setProductName] = useState('');
  const [brand, setBrand] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [warrantyPeriod, setWarrantyPeriod] = useState('');
  const [purchasePrice, setPurchasePrice] = useState('');
  const [notes, setNotes] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>((category as string) || 'other');
  const [hasFreeServices, setHasFreeServices] = useState(false);
  const [services, setServices] = useState<Service[]>([]);
  const [activeServiceDateIndex, setActiveServiceDateIndex] = useState<number | null>(null);
  const [syncToCalendar, setSyncToCalendar] = useState(false);

  useEffect(() => {
    const loadWarrantyForEdit = async () => {
      if (!isEditMode || !id) return;
      setIsLoadingWarranty(true);
      const { data, error } = await WarrantiesService.getWarrantyById(id as string);
      setIsLoadingWarranty(false);

      if (error || !data) {
        Alert.alert('Error', 'Could not load warranty for editing.');
        router.back();
        return;
      }

      setProductName(data.title || '');
      setBrand(data.provider || '');
      setNotes(data.notes || '');
      setSelectedCategory(data.category || (category as string) || 'other');
      if (data.purchase_date) {
        setPurchaseDate(new Date(data.purchase_date));
      }

      if (data.purchase_date && data.expiry_date) {
        const pDate = new Date(data.purchase_date);
        const eDate = new Date(data.expiry_date);
        const months =
          (eDate.getFullYear() - pDate.getFullYear()) * 12 +
          (eDate.getMonth() - pDate.getMonth());
        setWarrantyPeriod(String(Math.max(months, 1)));
      }
    };

    loadWarrantyForEdit();
  }, [id, isEditMode]);

  const handleScanDocument = async () => {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permission needed', 'Camera access is required to scan documents.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.7,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setUploadedFiles([...uploadedFiles, {
        uri: asset.uri,
        type: 'image/jpeg',
        name: `scan_${Date.now()}.jpg`
      }]);
    }
  };

  const handleUploadFiles = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      copyToCacheDirectory: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setUploadedFiles([...uploadedFiles, {
        uri: asset.uri,
        type: asset.mimeType || 'application/octet-stream',
        name: asset.name
      }]);
    }
  };

  const addService = () => {
    setServices([...services, {
      name: '',
      date: '',
      reminderBefore: 1,
      reminderUnit: 'days'
    }]);
  };

  const removeService = (index: number) => {
    setServices(services.filter((_, i) => i !== index));
  };

  const updateService = (index: number, field: keyof Service, value: any) => {
    const updatedServices = [...services];
    updatedServices[index] = { ...updatedServices[index], [field]: value };
    setServices(updatedServices);
  };

  const handleNext = () => {
    if (step === 1) {
      setStep(2);
    } else {
      handleSave();
    }
  };

  const handleSave = async () => {
    if (!productName || !brand || !warrantyPeriod) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const pDate = new Date(purchaseDate);
    if (isNaN(pDate.getTime())) {
      Alert.alert('Error', 'Please enter a valid Purchase Date');
      return;
    }

    const months = parseInt(warrantyPeriod);
    if (isNaN(months)) {
      Alert.alert('Error', 'Please enter a valid number for Warranty Period');
      return;
    }

    setIsSaving(true);
    
    // Calculate expiry date
    const eDate = new Date(pDate);
    eDate.setMonth(eDate.getMonth() + months);
    const expiryDateFormatted = eDate.toISOString().split('T')[0];
    const purchaseDateFormatted = pDate.toISOString().split('T')[0];

    const payload = {
      title: productName,
      provider: brand,
      purchase_date: purchaseDateFormatted,
      expiry_date: expiryDateFormatted,
      notes: notes,
      category: selectedCategory || 'other',
    };

    const isOnline = await SyncService.isOnline();

    if (!isOnline && !isEditMode) {
      await SyncService.addToQueue('ADD_WARRANTY', { payload, uploadedFiles });
      setIsSaving(false);
      Alert.alert('Offline', 'You are offline. Warranty saved locally and will sync when internet is available.', [
        { text: 'OK', onPress: () => router.push('/(tabs)') }
      ]);
      return;
    }

    const { error } = isEditMode
      ? await WarrantiesService.updateWarrantyWithDocuments(id as string, payload, uploadedFiles)
      : await WarrantiesService.addWarrantyWithDocuments(payload, uploadedFiles);

    setIsSaving(false);

    if (!error && syncToCalendar) {
      await CalendarSyncService.syncToCalendar(
        `Warranty Expires: ${productName}`,
        eDate,
        `Warranty for ${productName} (${brand}) is expiring.`
      );
    }

    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', isEditMode ? 'Warranty updated successfully!' : 'Warranty saved successfully!', [
        { text: 'OK', onPress: () => router.push('/(tabs)') }
      ]);
    }
  };

  const getCategoryName = () => {
    const categories: { [key: string]: string } = {
      'electronics': 'Electronics',
      'automotive': 'Automotive',
      'furniture': 'Furniture',
      'appliances': 'Home Appliances',
      'fitness': 'Health & Fitness',
      'tools': 'Tools & Equipment',
      'jewelry': 'Jewelry & Watches',
      'sports': 'Sports & Outdoor',
      'other': 'Other',
    };
    return categories[category as string] || 'Unknown Category';
  };

  if (isLoadingWarranty) {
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

  if (step === 1) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={24} color="#1F2937" />
          </TouchableOpacity>
          <Text style={styles.title}>{isEditMode ? 'Edit Warranty' : 'Add Warranty'}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryName}>{getCategoryName()}</Text>
            <Text style={styles.categoryDescription}>
              Upload or scan your purchase receipt, warranty card, or product manual
            </Text>
          </View>

          <View style={styles.uploadSection}>
            <Text style={styles.sectionTitle}>Upload Documents (Optional)</Text>
            
            <View style={styles.uploadOptions}>
              <TouchableOpacity style={styles.uploadButton} onPress={handleScanDocument}>
                <Camera size={32} color="#2563EB" />
                <Text style={styles.uploadButtonTitle}>Scan Document</Text>
                <Text style={styles.uploadButtonSubtitle}>Use camera to scan receipt</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.uploadButton} onPress={handleUploadFiles}>
                <Upload size={32} color="#2563EB" />
                <Text style={styles.uploadButtonTitle}>Upload Files</Text>
                <Text style={styles.uploadButtonSubtitle}>Choose from gallery</Text>
              </TouchableOpacity>
            </View>

            {uploadedFiles.length > 0 && (
              <View style={styles.uploadedFiles}>
                <Text style={styles.uploadedFilesTitle}>Uploaded Files ({uploadedFiles.length})</Text>
                {uploadedFiles.map((file, index) => (
                  <View key={index} style={styles.fileItem}>
                    <Text style={styles.fileName}>{file.name}</Text>
                    <TouchableOpacity onPress={() => setUploadedFiles(uploadedFiles.filter((_, i) => i !== index))}>
                      <X size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>

        <View style={styles.footer}>
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextButtonText}>{isEditMode ? 'Continue Editing' : 'Continue'}</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => setStep(1)}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>{isEditMode ? 'Edit Details' : 'Product Details'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.keyboardAvoidingContent}>
        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Category *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryTabs}>
              {categoryOptions.map((item) => (
                <TouchableOpacity
                  key={item}
                  style={[styles.categoryTab, selectedCategory === item && styles.categoryTabActive]}
                  onPress={() => setSelectedCategory(item)}
                >
                  <Text style={[styles.categoryTabText, selectedCategory === item && styles.categoryTabTextActive]}>
                    {item.charAt(0).toUpperCase() + item.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Product Name *</Text>
            <View style={styles.inputContainer}>
              <Package size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter product name"
                value={productName}
                onChangeText={setProductName}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Brand *</Text>
            <View style={styles.inputContainer}>
              <User size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter brand name"
                value={brand}
                onChangeText={setBrand}
              />
            </View>
          </View>

          <View style={styles.row}>
            <View style={[styles.inputGroup, { flex: 1, marginRight: 8 }]}>
              <Text style={styles.label}>Purchase Date *</Text>
              <TouchableOpacity onPress={() => setShowDatePicker(true)} style={styles.inputContainer}>
                <Calendar size={20} color="#6B7280" style={styles.inputIcon} />
                <Text style={[styles.input, { color: purchaseDate ? '#1F2937' : '#9CA3AF' }]}>
                  {purchaseDate ? purchaseDate.toISOString().split('T')[0] : 'Select Date'}
                </Text>
              </TouchableOpacity>
              {showDatePicker && (
                <DateTimePicker
                  value={purchaseDate || new Date()}
                  mode="date"
                  display="default"
                  onChange={(event, selectedDate) => {
                    setShowDatePicker(false);
                    if (selectedDate) setPurchaseDate(selectedDate);
                  }}
                />
              )}
            </View>

            <View style={[styles.inputGroup, { flex: 1, marginLeft: 8 }]}>
              <Text style={styles.label}>Warranty (Months) *</Text>
              <View style={styles.inputContainer}>
                <TextInput
                  style={styles.input}
                  placeholder="12"
                  value={warrantyPeriod}
                  onChangeText={setWarrantyPeriod}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Purchase Price (Optional)</Text>
            <View style={styles.inputContainer}>
              <DollarSign size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="0.00"
                value={purchasePrice}
                onChangeText={setPurchasePrice}
                keyboardType="numeric"
              />
            </View>
          </View>

          <View style={styles.switchContainer}>
            <Text style={styles.switchLabel}>Has Free Services?</Text>
            <Switch
              value={hasFreeServices}
              onValueChange={setHasFreeServices}
              trackColor={{ false: '#E5E7EB', true: '#2563EB' }}
              thumbColor={hasFreeServices ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>

          <View style={styles.switchContainer}>
            <Text style={styles.switchLabel}>Sync Expiration to Calendar</Text>
            <Switch
              value={syncToCalendar}
              onValueChange={setSyncToCalendar}
              trackColor={{ false: '#E5E7EB', true: '#2563EB' }}
              thumbColor={syncToCalendar ? '#FFFFFF' : '#FFFFFF'}
            />
          </View>

          {hasFreeServices && (
            <View style={styles.servicesSection}>
              <View style={styles.serviceHeader}>
                <Text style={styles.serviceTitle}>Free Services</Text>
                <TouchableOpacity style={styles.addButton} onPress={addService}>
                  <Plus size={20} color="#2563EB" />
                  <Text style={styles.addButtonText}>Add Service</Text>
                </TouchableOpacity>
              </View>

              {services.map((service, index) => (
                <View key={index} style={styles.serviceItem}>
                  <View style={styles.serviceHeader}>
                    <Text style={styles.serviceLabel}>Service {index + 1}</Text>
                    {services.length > 1 && (
                      <TouchableOpacity onPress={() => removeService(index)}>
                        <X size={20} color="#DC2626" />
                      </TouchableOpacity>
                    )}
                  </View>

                  <TextInput
                    style={styles.serviceInput}
                    placeholder="Service name (e.g., Annual Maintenance)"
                    value={service.name}
                    onChangeText={(value) => updateService(index, 'name', value)}
                  />

                  <TouchableOpacity
                    style={styles.serviceInput}
                    onPress={() => setActiveServiceDateIndex(index)}
                  >
                    <Text style={{ color: service.date ? '#1F2937' : '#9CA3AF' }}>
                      {service.date || 'Service date (YYYY-MM-DD)'}
                    </Text>
                  </TouchableOpacity>
                  {activeServiceDateIndex === index && (
                    <DateTimePicker
                      value={service.date ? new Date(service.date) : new Date()}
                      mode="date"
                      display="default"
                      onChange={(event, selectedDate) => {
                        setActiveServiceDateIndex(null);
                        if (selectedDate) {
                          updateService(index, 'date', selectedDate.toISOString().split('T')[0]);
                        }
                      }}
                    />
                  )}

                  <View style={styles.reminderRow}>
                    <Text style={styles.reminderLabel}>Remind me:</Text>
                    <TextInput
                      style={styles.reminderInput}
                      placeholder="1"
                      value={service.reminderBefore.toString()}
                      onChangeText={(value) => updateService(index, 'reminderBefore', parseInt(value) || 1)}
                      keyboardType="numeric"
                    />
                    <View style={styles.unitSelector}>
                      {['hours', 'days', 'weeks'].map((unit) => (
                        <TouchableOpacity
                          key={unit}
                          style={[
                            styles.unitButton,
                            service.reminderUnit === unit && styles.unitButtonActive
                          ]}
                          onPress={() => updateService(index, 'reminderUnit', unit)}
                        >
                          <Text style={[
                            styles.unitButtonText,
                            service.reminderUnit === unit && styles.unitButtonTextActive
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
          )}

        </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Notes (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Additional notes..."
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={4}
              textAlignVertical="top"
            />
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.nextButton} onPress={handleNext} disabled={isSaving}>
          <Text style={styles.nextButtonText}>
            {isSaving ? 'Saving...' : isEditMode ? 'Update Warranty' : 'Save Warranty'}
          </Text>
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
  categoryHeader: {
    alignItems: 'center',
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  categoryName: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
  },
  categoryDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  uploadSection: {
    marginBottom: 32,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  uploadOptions: {
    gap: 16,
  },
  uploadButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#2563EB',
    borderStyle: 'dashed',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  uploadButtonTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#2563EB',
    marginTop: 12,
    marginBottom: 4,
    textAlign: 'center',
  },
  uploadButtonSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  uploadedFiles: {
    marginTop: 24,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
  },
  uploadedFilesTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  fileItem: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  fileName: {
    fontSize: 14,
    color: '#1F2937',
  },
  form: {
    gap: 16,
    marginBottom: 24,
  },
  inputGroup: {
    gap: 8,
  },
  categoryTabs: {
    gap: 8,
    paddingVertical: 2,
  },
  categoryTab: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  categoryTabActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  categoryTabText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  categoryTabTextActive: {
    color: '#FFFFFF',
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
  servicesSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  serviceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  serviceTitle: {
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
  serviceItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  serviceLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#1F2937',
  },
  serviceInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
    fontSize: 14,
    color: '#1F2937',
    marginBottom: 8,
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
  footer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  nextButton: {
    backgroundColor: '#2563EB',
    borderRadius: 12,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});