import React, { useEffect, useMemo, useState } from 'react';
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
  Modal,
  Alert,
} from 'react-native';
import { router } from 'expo-router';
import { ArrowLeft, Search, Filter, MoreHorizontal, Package } from 'lucide-react-native';
import { WarrantiesService } from '@/src/services/warranties';
import { TypewriterTextInput } from '@/src/components/TypewriterTextInput';

export default function WarrantyListScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');
  const [expiringWindowValue, setExpiringWindowValue] = useState('4');
  const [expiringWindowUnit, setExpiringWindowUnit] = useState<'days' | 'weeks' | 'months'>('weeks');
  const [warranties, setWarranties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState('');

  useEffect(() => {
    const fetchWarranties = async () => {
      setLoading(true);
      const { data, error } = await WarrantiesService.getWarranties();
      if (error) {
        setErrorText(error.message || 'Failed to load warranties');
      } else {
        setWarranties(data || []);
        setErrorText('');
      }
      setLoading(false);
    };

    fetchWarranties();
  }, []);

  const handleBack = () => {
    router.back();
  };

  const handleWarrantyPress = (warrantyId: string) => {
    router.push(`/warranty-details?id=${warrantyId}`);
  };

  const handleEditWarranty = (id: string) => {
    Alert.alert(
      'Edit Warranty',
      'Do you want to update the document image as well?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'No, just details', onPress: () => router.push(`/add-warranty?mode=edit&id=${id}&updateImage=no`) },
        { text: 'Yes, update image', onPress: () => router.push(`/add-warranty?mode=edit&id=${id}&updateImage=yes`) },
      ]
    );
  };

  const getStatusFromExpiry = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
    if (daysLeft < 0) return 'expired';
    if (daysLeft <= 7) return 'expiring';
    return 'active';
  };

  const getWarrantyPreviewImage = (warranty: any) => {
    const imageDoc = warranty?.documents?.find((doc: any) => doc.document_type?.includes('image'));
    return imageDoc?.file_url || null;
  };

  const getDaysUntilExpiry = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    return (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
  };

  const getExpiringWindowInDays = () => {
    const safeValue = Math.max(parseInt(expiringWindowValue, 10) || 1, 1);
    switch (expiringWindowUnit) {
      case 'days':
        return safeValue;
      case 'weeks':
        return safeValue * 7;
      case 'months':
        return safeValue * 30;
      default:
        return 30;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return '#059669';
      case 'expiring': return '#EA580C';
      case 'expired': return '#DC2626';
      default: return '#6B7280';
    }
  };

  const filteredWarranties = useMemo(() => warranties.filter(warranty => {
    const normalizedTitle = (warranty.title || '').toLowerCase();
    const normalizedProvider = (warranty.provider || '').toLowerCase();
    const status = getStatusFromExpiry(warranty.expiry_date);
    const daysLeft = getDaysUntilExpiry(warranty.expiry_date);
    const matchesSearch = normalizedTitle.includes(searchQuery.toLowerCase()) ||
                         normalizedProvider.includes(searchQuery.toLowerCase());
    const matchesFilter = selectedFilter === 'all'
      || status === selectedFilter
      || (selectedFilter === 'expiring-custom' &&
          daysLeft >= 0 &&
          daysLeft <= getExpiringWindowInDays());
    const category = (warranty.category || 'other').toLowerCase();
    const matchesCategory = selectedCategoryFilter === 'all' || category === selectedCategoryFilter;
    return matchesSearch && matchesFilter && matchesCategory;
  }), [warranties, searchQuery, selectedFilter, selectedCategoryFilter, expiringWindowUnit, expiringWindowValue]);
  const availableCategories = useMemo(
    () => ['all', ...new Set(warranties.map((item) => (item.category || 'other').toLowerCase()))],
    [warranties]
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>All Warranties</Text>
        <TouchableOpacity style={styles.filterButton}>
          <Filter size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <View style={styles.searchContainer}>
        <View style={styles.searchInputContainer}>
          <Search size={20} color="#6B7280" style={styles.searchIcon} />
          <TypewriterTextInput
            style={styles.searchInput}
            placeholderText="Search warranties..."
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>
      </View>

      <View style={styles.filterTabs}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabsContent}>
          {['all', 'active', 'expiring', 'expiring-custom', 'expired'].map((filter) => (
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
                {filter === 'expiring-custom'
                  ? 'Expiring (Custom)'
                  : filter.charAt(0).toUpperCase() + filter.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <View style={styles.categoryFilterTabs}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabsContent}>
          {availableCategories.map((category) => (
            <TouchableOpacity
              key={category}
              style={[
                styles.categoryTab,
                selectedCategoryFilter === category && styles.categoryTabActive
              ]}
              onPress={() => setSelectedCategoryFilter(category)}
            >
              <Text style={[
                styles.categoryTabText,
                selectedCategoryFilter === category && styles.categoryTabTextActive
              ]}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {selectedFilter === 'expiring-custom' && (
        <View style={styles.customFilterContainer}>
          <Text style={styles.customFilterTitle}>Show expiring within</Text>
          <View style={styles.customFilterControls}>
            <TextInput
              style={styles.customFilterInput}
              value={expiringWindowValue}
              onChangeText={setExpiringWindowValue}
              keyboardType="number-pad"
              placeholder="4"
            />
            <View style={styles.unitTabs}>
              {(['days', 'weeks', 'months'] as const).map((unit) => (
                <TouchableOpacity
                  key={unit}
                  style={[styles.unitTab, expiringWindowUnit === unit && styles.unitTabActive]}
                  onPress={() => setExpiringWindowUnit(unit)}
                >
                  <Text style={[styles.unitTabText, expiringWindowUnit === unit && styles.unitTabTextActive]}>
                    {unit}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#2563EB" />
            <Text style={styles.loadingText}>Loading warranties...</Text>
          </View>
        )}

        {!loading && Boolean(errorText) && (
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>{errorText}</Text>
          </View>
        )}

        {!loading && !errorText && (
          <Text style={styles.resultsText}>
            {filteredWarranties.length} warranties found
          </Text>
        )}

        {!loading && !errorText && filteredWarranties.map((warranty) => (
          <TouchableOpacity
            key={warranty.id}
            style={styles.warrantyCard}
            onPress={() => handleWarrantyPress(warranty.id as string)}
          >
            {getWarrantyPreviewImage(warranty) ? (
              <Image source={{ uri: getWarrantyPreviewImage(warranty) }} style={styles.warrantyImage} />
            ) : (
              <View style={styles.warrantyImagePlaceholder}>
                <Package size={28} color="#6B7280" />
              </View>
            )}
            <View style={styles.warrantyInfo}>
              <View style={styles.warrantyHeader}>
                <Text style={styles.warrantyName} numberOfLines={1}>{warranty.title}</Text>
                <TouchableOpacity style={styles.moreButton} onPress={() => handleEditWarranty(warranty.id)}>
                  <MoreHorizontal size={20} color="#9CA3AF" />
                </TouchableOpacity>
              </View>
              <Text style={styles.warrantyBrand}>{warranty.provider}</Text>
              <Text style={styles.warrantyCategory}>{warranty.category}</Text>
              <View style={styles.warrantyFooter}>
                <Text style={styles.warrantyExpiry}>
                  Expires: {new Date(warranty.expiry_date).toLocaleDateString()}
                </Text>
                <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(getStatusFromExpiry(warranty.expiry_date))}15` }]}>
                  <Text style={[styles.statusText, { color: getStatusColor(getStatusFromExpiry(warranty.expiry_date)) }]}>
                    {getStatusFromExpiry(warranty.expiry_date).charAt(0).toUpperCase() +
                      getStatusFromExpiry(warranty.expiry_date).slice(1)}
                  </Text>
                </View>
              </View>
            </View>
          </TouchableOpacity>
        ))}

        {!loading && !errorText && filteredWarranties.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateTitle}>No warranties found</Text>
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
  categoryFilterTabs: {
    marginBottom: 20,
    marginTop: -4,
  },
  categoryTab: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    marginVertical: 4,
  },
  categoryTabActive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#2563EB',
    borderWidth: 1.5,
  },
  categoryTabText: {
    fontSize: 13,
    fontWeight: '500',
    color: '#6B7280',
  },
  categoryTabTextActive: {
    color: '#2563EB',
    fontWeight: '700',
  },
  customFilterContainer: {
    marginHorizontal: 20,
    marginBottom: 14,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  customFilterTitle: {
    fontSize: 13,
    color: '#4338CA',
    fontWeight: '600',
    marginBottom: 8,
  },
  customFilterControls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  customFilterInput: {
    width: 64,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#C7D2FE',
    backgroundColor: '#FFFFFF',
    textAlign: 'center',
    fontSize: 15,
    color: '#1F2937',
  },
  unitTabs: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    overflow: 'hidden',
  },
  unitTab: {
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  unitTabActive: {
    backgroundColor: '#4F46E5',
  },
  unitTabText: {
    color: '#6B7280',
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  unitTabTextActive: {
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
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 14,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
  },
  errorContainer: {
    backgroundColor: '#FEF2F2',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FECACA',
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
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
  warrantyImagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 12,
    backgroundColor: '#F9FAFB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  warrantyImage: {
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
  warrantyCategory: {
    fontSize: 12,
    color: '#9CA3AF',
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