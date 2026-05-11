import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Camera, Upload, FileText, Folder, Tag, AlignLeft } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { VaultService, VaultDocumentUpload } from '@/src/services/vault';
import { SyncService } from '@/src/services/sync';

export default function AddVaultItemScreen() {
  const { category, id, mode, updateImage } = useLocalSearchParams();
  const isEditMode = mode === 'edit' && typeof id === 'string';
  const categoryOptions = [
    'identity',
    'financial',
    'insurance',
    'education',
    'property',
    'employment',
    'medical',
    'legal',
    'other',
  ] as const;

  const getInitialStep = () => {
    if (!isEditMode) return 1;
    if (updateImage === 'yes') return 1;
    if (updateImage === 'no') return 2;
    return 2;
  };

  const [step, setStep] = useState(getInitialStep); // 1: Upload, 2: Form
  const [uploadedFiles, setUploadedFiles] = useState<VaultDocumentUpload[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoadingDocument, setIsLoadingDocument] = useState(false);
  
  // Form fields
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [folder, setFolder] = useState('');
  const [tags, setTags] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>((category as string) || 'other');

  useEffect(() => {
    if (!isEditMode || !id) return;
    const loadDocument = async () => {
      setIsLoadingDocument(true);
      const { data, error } = await VaultService.getVaultDocumentById(id as string);
      setIsLoadingDocument(false);

      if (error || !data) {
        Alert.alert('Error', 'Could not load document for editing.');
        router.back();
        return;
      }

      const fileName = data.file_url?.split('/').pop() || '';
      const [prefixedName] = fileName.split('__');
      if (fileName.includes('__') && prefixedName) {
        const formatted = prefixedName
          .split('-')
          .filter(Boolean)
          .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ');
        setTitle(formatted);
      } else {
        setTitle(fileName.replace(/^\d+_/, ''));
      }

      const marker = '/vault/';
      const markerIndex = data.file_url?.indexOf(marker);
      if (markerIndex >= 0) {
        const pathAfterVault = decodeURIComponent(data.file_url.slice(markerIndex + marker.length));
        const parsedCategory = pathAfterVault.split('/')[0];
        if (parsedCategory) setSelectedCategory(parsedCategory);
      }
    };
    loadDocument();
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
      setUploadedFiles((prev) => [
        ...prev,
        {
          uri: asset.uri,
          type: 'image/jpeg',
          name: `vault_scan_${Date.now()}.jpg`,
        },
      ]);
    }
  };

  const handleUploadFiles = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      copyToCacheDirectory: true,
      multiple: true,
    });

    if (!result.canceled && result.assets.length > 0) {
      const files = result.assets.map((asset) => ({
        uri: asset.uri,
        type: asset.mimeType || 'application/octet-stream',
        name: asset.name,
      }));
      setUploadedFiles((prev) => [...prev, ...files]);
    }
  };

  const handleNext = () => {
    if (step === 1) {
      setStep(2);
    } else {
      handleSave();
    }
  };

  const handleSave = async () => {
    if (!isEditMode && uploadedFiles.length === 0) {
      Alert.alert('Error', 'Please upload at least one file');
      return;
    }

    const isOnline = await SyncService.isOnline();

    if (!isOnline && !isEditMode) {
      await SyncService.addToQueue('ADD_VAULT', {
        category: selectedCategory || 'other',
        uploadedFiles,
        title
      });
      setIsSaving(false);
      Alert.alert('Offline', 'You are offline. Document saved locally and will sync when internet is available.', [
        { text: 'OK', onPress: () => router.push('/(tabs)/vault') }
      ]);
      return;
    }

    const { error } = isEditMode
      ? await VaultService.updateVaultDocument(id as string, {
          displayName: title,
          replacementFile: uploadedFiles[0] || null,
          category: selectedCategory,
        })
      : await VaultService.addVaultDocuments(
          selectedCategory || 'other',
          uploadedFiles,
          title
        );
    setIsSaving(false);

    if (error) {
      Alert.alert('Error', error.message || 'Failed to save document');
      return;
    }

    Alert.alert('Success', isEditMode ? 'Document updated successfully!' : 'Document saved successfully!', [
      { text: 'OK', onPress: () => router.push('/(tabs)/vault') }
    ]);
  };

  const getCategoryName = (categoryId?: string) => {
    const categories: { [key: string]: string } = {
      'identity': 'Identity Documents',
      'financial': 'Financial Documents',
      'insurance': 'Insurance Policies',
      'education': 'Education Certificates',
      'property': 'Property Documents',
      'employment': 'Employment Records',
      'medical': 'Medical Records',
      'legal': 'Legal Documents',
      'other': 'Other Documents',
    };
    return categories[categoryId || (category as string)] || 'Unknown Category';
  };

  if (isLoadingDocument) {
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
          <Text style={styles.title}>{isEditMode ? 'Edit Document' : 'Add Document'}</Text>
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <View style={styles.categoryHeader}>
            <Text style={styles.categoryName}>{getCategoryName(selectedCategory)}</Text>
            <Text style={styles.categoryDescription}>
              Upload or scan your documents to store them securely in your vault
            </Text>
          </View>

          <View style={styles.uploadSection}>
            <Text style={styles.sectionTitle}>
              {isEditMode ? 'Replace File (Optional)' : 'Upload Documents'}
            </Text>
            
            <View style={styles.uploadOptions}>
              <TouchableOpacity style={styles.uploadButton} onPress={handleScanDocument}>
                <Camera size={32} color="#2563EB" />
                <Text style={styles.uploadButtonTitle}>Scan Document</Text>
                <Text style={styles.uploadButtonSubtitle}>Use camera to scan documents</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.uploadButton} onPress={handleUploadFiles}>
                <Upload size={32} color="#2563EB" />
                <Text style={styles.uploadButtonTitle}>Upload Files</Text>
                <Text style={styles.uploadButtonSubtitle}>Choose from gallery or files</Text>
              </TouchableOpacity>
            </View>

            {uploadedFiles.length > 0 && (
              <View style={styles.uploadedFiles}>
                <Text style={styles.uploadedFilesTitle}>Uploaded Files ({uploadedFiles.length})</Text>
                {uploadedFiles.map((file, index) => (
                  <View key={index} style={styles.fileItem}>
                    <Text style={styles.fileName}>{file.name}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.securitySection}>
            <Text style={styles.securityTitle}>🔒 Secure Storage</Text>
            <Text style={styles.securityDescription}>
              {isEditMode
                ? 'You can update the document title without uploading a new file.'
                : 'Your documents are encrypted and stored securely. Only you have access to your vault.'}
            </Text>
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
        <Text style={styles.title}>{isEditMode ? 'Edit Details' : 'Document Details'}</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.keyboardAvoidingContent}>
        <View style={styles.categoryInfo}>
          <Text style={styles.categoryLabel}>Category</Text>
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

        {uploadedFiles.length > 0 && (
          <View style={styles.filesInfo}>
            <Text style={styles.filesLabel}>Uploaded Files</Text>
            {uploadedFiles.map((file, index) => (
              <View key={index} style={styles.fileItem}>
                <FileText size={16} color="#6B7280" />
                <Text style={styles.fileName}>{file.name}</Text>
              </View>
            ))}
          </View>
        )}

        <View style={styles.form}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Title *</Text>
            <View style={styles.inputContainer}>
              <FileText size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Enter document title"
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
                placeholder="Enter subtitle or additional info"
                value={subtitle}
                onChangeText={setSubtitle}
              />
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Folder (Optional)</Text>
            <View style={styles.inputContainer}>
              <Folder size={20} color="#6B7280" style={styles.inputIcon} />
              <TextInput
                style={styles.input}
                placeholder="Organize in folder (e.g., Personal, Work)"
                value={folder}
                onChangeText={setFolder}
              />
            </View>
          </View>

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
            <Text style={styles.helpText}>
              Use tags to make documents easier to find (e.g., important, renewal, backup)
            </Text>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Description (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add any additional notes or description..."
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
        <TouchableOpacity style={styles.nextButton} onPress={handleNext} disabled={isSaving}>
          <Text style={styles.nextButtonText}>
            {isSaving ? 'Saving...' : isEditMode ? 'Update Document' : 'Save to Vault'}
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
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 12,
    marginBottom: 8,
    gap: 8,
  },
  fileName: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  securitySection: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 20,
    marginBottom: 32,
  },
  securityTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  securityDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  categoryInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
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
  filesInfo: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filesLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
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
  helpText: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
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