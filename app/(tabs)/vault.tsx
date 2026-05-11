import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Image,
  Alert,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Search, FileText, CreditCard, Shield, GraduationCap, Building, Briefcase, FileImage, Plus, List, MoreHorizontal } from 'lucide-react-native';
import { VaultService } from '@/src/services/vault';
import { FilterChips } from '@/src/components/FilterChips';
import { TypewriterTextInput } from '@/src/components/TypewriterTextInput';
import { SyncService } from '@/src/services/sync';

const categories = [
  { id: 'identity', name: 'Identity Documents', icon: FileText, color: '#EBF4FF' },
  { id: 'financial', name: 'Financial Documents', icon: CreditCard, color: '#F0FDF4' },
  { id: 'insurance', name: 'Insurance Policies', icon: Shield, color: '#FEF3E2' },
  { id: 'education', name: 'Education Certificates', icon: GraduationCap, color: '#FDF2F8' },
  { id: 'property', name: 'Property Documents', icon: Building, color: '#F0F9FF' },
  { id: 'employment', name: 'Employment Records', icon: Briefcase, color: '#F5F3FF' },
  { id: 'medical', name: 'Medical Records', icon: FileImage, color: '#ECFDF5' },
  { id: 'legal', name: 'Legal Documents', icon: FileText, color: '#FEF3E2' },
  { id: 'other', name: 'Other Documents', icon: Plus, color: '#F8FAFC' },
];

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function VaultScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDocuments = async () => {
    setLoading(true);
    const isOnline = await SyncService.isOnline();

    if (isOnline) {
      const { data } = await VaultService.getVaultDocuments();
      if (data) {
        setDocuments(data);
        await SyncService.cacheData('vault', data);
      }
    } else {
      const cachedData = await SyncService.getCachedData('vault');
      if (cachedData) {
        setDocuments(cachedData);
      }
    }
    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchDocuments();
    }, [])
  );

  const handleCategoryPress = (categoryId: string) => {
    router.push(`/add-vault-item?category=${categoryId}`);
  };

  const handleDocumentPress = (documentId: string) => {
    router.push(`/vault-details?id=${documentId}`);
  };

  const handleEditVault = (id: string) => {
    Alert.alert(
      'Edit Document',
      'Do you want to update the document image as well?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'No, just details', onPress: () => router.push(`/add-vault-item?mode=edit&id=${id}&updateImage=no`) },
        { text: 'Yes, update image', onPress: () => router.push(`/add-vault-item?mode=edit&id=${id}&updateImage=yes`) },
      ]
    );
  };

  const filteredDocuments = useMemo(() => {
    let filtered = documents;

    if (filterType !== 'all') {
      filtered = filtered.filter((doc) => {
        const type = (doc.document_type || '').toLowerCase();
        if (filterType === 'image') return type.includes('image');
        if (filterType === 'pdf') return type.includes('pdf');
        if (filterType === 'other') return !type.includes('image') && !type.includes('pdf');
        return true;
      });
    }

    const query = searchQuery.trim().toLowerCase();
    if (query) {
      filtered = filtered.filter((document) => {
        const filename = document.file_url?.split('/').pop()?.toLowerCase() || '';
        const type = (document.document_type || '').toLowerCase();
        return filename.includes(query) || type.includes(query);
      });
    }
    
    return filtered;
  }, [documents, searchQuery, filterType]);

  const getVaultDisplayName = (document: any) => {
    const fileName = document.file_url?.split('/').pop() || 'Document';
    const [prefixedName] = fileName.split('__');
    if (fileName.includes('__') && prefixedName) {
      return prefixedName
        .split('-')
        .filter(Boolean)
        .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
    }
    return fileName.replace(/^\d+_/, '');
  };

  const isImageDocument = (document: any) => document.document_type?.includes('image');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>My Vault</Text>
          <Text style={styles.subtitle}>Secure document storage</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerButton} onPress={() => router.push('/vault-list')}>
            <List size={24} color="#1F2937" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.searchContainer}>
          <View style={styles.searchInputContainer}>
            <Search size={20} color="#6B7280" style={styles.searchIcon} />
            <TypewriterTextInput
              style={styles.searchInput}
              placeholderText="Search documents..."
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
            <Text style={styles.sectionTitle}>Add New Document</Text>
            <View style={styles.categoriesGrid}>
              {categories.map((category) => {
                const IconComponent = category.icon;
                return (
                  <TouchableOpacity
                    key={category.id}
                    style={styles.categoryCard}
                    onPress={() => handleCategoryPress(category.id)}
                  >
                    <View style={[styles.categoryIcon, { backgroundColor: category.color }]}>
                      <IconComponent size={24} color="#6B7280" />
                    </View>
                    <Text style={styles.categoryName}>{category.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Recent Documents</Text>
          <FilterChips 
            options={[
              { id: 'all', label: 'All Documents' },
              { id: 'image', label: 'Images' },
              { id: 'pdf', label: 'PDFs' },
              { id: 'other', label: 'Others' }
            ]} 
            selectedId={filterType} 
            onSelect={setFilterType} 
          />

          {loading ? (
            <ActivityIndicator size="large" color="#1F2937" style={{ marginTop: 20, marginBottom: 32 }} />
          ) : filteredDocuments.length > 0 ? (
            <ScrollView style={{ maxHeight: 312 }} nestedScrollEnabled showsVerticalScrollIndicator={true}>
              {filteredDocuments.slice(0, 5).map((document) => (
                <TouchableOpacity
                  key={document.id}
                  style={styles.documentCard}
                  onPress={() => handleDocumentPress(document.id)}
                >
                  {isImageDocument(document) ? (
                    <Image source={{ uri: document.file_url }} style={styles.documentThumb} />
                  ) : (
                    <View style={styles.documentIcon}>
                      <FileText size={24} color="#6B7280" />
                    </View>
                  )}
                  <View style={styles.documentInfo}>
                    <View style={styles.documentHeader}>
                      <Text style={styles.documentName} numberOfLines={1}>{getVaultDisplayName(document)}</Text>
                      <TouchableOpacity style={styles.moreButton} onPress={() => handleEditVault(document.id)}>
                        <MoreHorizontal size={20} color="#9CA3AF" />
                      </TouchableOpacity>
                    </View>
                    <Text style={styles.documentCategory}>Vault Document</Text>
                    <View style={styles.documentFooter}>
                      <Text style={styles.documentDate}>
                        Added: {new Date(document.created_at).toLocaleDateString()}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: '#EBF4FF' }]}>
                        <Text style={[styles.statusText, { color: '#2563EB' }]}>
                          {(document.document_type || 'FILE').replace('application/', '').toUpperCase()}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.subtitle}>No vault documents found yet.</Text>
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
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  categoryName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#1F2937',
    textAlign: 'center',
  },
  documentCard: {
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
  documentIcon: {
    width: 64,
    height: 64,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  documentThumb: {
    width: 64,
    height: 64,
    borderRadius: 12,
    marginRight: 16,
  },
  documentInfo: {
    flex: 1,
    minHeight: 64,
    justifyContent: 'space-between',
  },
  documentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  documentName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  moreButton: {
    padding: 4,
    marginLeft: 8,
  },
  documentCategory: {
    fontSize: 14,
    color: '#6B7280',
  },
  documentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  documentDate: {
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