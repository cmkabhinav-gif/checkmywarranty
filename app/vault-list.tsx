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
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { ArrowLeft, Search, Filter, FileText, MoreHorizontal, Folder } from 'lucide-react-native';
import { VaultService } from '@/src/services/vault';

export default function VaultListScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDocuments = async () => {
    setLoading(true);
    const { data } = await VaultService.getVaultDocuments();
    setDocuments(data || []);
    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchDocuments();
    }, [])
  );

  const handleBack = () => {
    router.back();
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

  const getDocumentCategory = (document: any) => {
    const marker = '/vault/';
    const fileUrl = document.file_url || '';
    const markerIndex = fileUrl.indexOf(marker);
    if (markerIndex < 0) return 'other';
    const pathAfterVault = decodeURIComponent(fileUrl.slice(markerIndex + marker.length));
    return (pathAfterVault.split('/')[0] || 'other').toLowerCase();
  };

  const categories = useMemo(
    () => Array.from(new Set(documents.map((doc) => getDocumentCategory(doc)))),
    [documents]
  );

  const filteredDocuments = useMemo(() => documents.filter(document => {
    const fileName = (document.file_url?.split('/').pop() || '').toLowerCase();
    const type = (document.document_type || '').toLowerCase();
    const category = getDocumentCategory(document);
    const matchesSearch = fileName.includes(searchQuery.toLowerCase()) || type.includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === 'all' || category === selectedFilter;
    return matchesSearch && matchesFilter;
  }), [documents, searchQuery, selectedFilter]);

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
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>All Documents</Text>
        <TouchableOpacity style={styles.filterButton}>
          <Filter size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color="#6B7280" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search documents..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <View style={styles.filterTabs}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabsContent}>
          <TouchableOpacity
            style={[
              styles.filterTab,
              selectedFilter === 'all' && styles.filterTabActive
            ]}
            onPress={() => setSelectedFilter('all')}
          >
            <Text style={[
              styles.filterTabText,
              selectedFilter === 'all' && styles.filterTabTextActive
            ]}>
              All
            </Text>
          </TouchableOpacity>
          {categories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.filterTab,
                selectedFilter === category && styles.filterTabActive
              ]}
              onPress={() => setSelectedFilter(category)}
            >
              <Text style={[
                styles.filterTabText,
                selectedFilter === category && styles.filterTabTextActive
              ]}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading ? (
          <ActivityIndicator size="large" color="#1F2937" style={{ marginTop: 20 }} />
        ) : (
          <Text style={styles.resultsText}>
            {filteredDocuments.length} documents found
          </Text>
        )}

        {!loading && filteredDocuments.map((document) => (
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
              <Text style={styles.documentCategory}>
                {getDocumentCategory(document).charAt(0).toUpperCase() + getDocumentCategory(document).slice(1)}
              </Text>
              <View style={styles.documentFooter}>
                <View style={styles.documentMeta}>
                  <Folder size={12} color="#9CA3AF" />
                  <Text style={styles.documentFolder}>Vault</Text>
                  <Text style={styles.documentSeparator}>•</Text>
                  <Text style={styles.documentDate}>
                    {new Date(document.created_at).toLocaleDateString()}
                  </Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: '#EBF4FF' }]}>
                  <Text style={[styles.statusText, { color: '#2563EB' }]}>
                    {(document.document_type || 'file').replace('application/', '').toUpperCase()}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {!loading && filteredDocuments.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>No documents found</Text>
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
  documentCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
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
  documentMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  documentFolder: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  documentSeparator: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  documentDate: {
    fontSize: 13,
    color: '#9CA3AF',
  },
  documentFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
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