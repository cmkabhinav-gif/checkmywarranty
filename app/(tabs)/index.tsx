import React, { useMemo, useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
  Alert,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Search, Plus, Smartphone, Car, Sofa, Dumbbell, Wrench, Gem, Trophy, Package, Chrome as Home, List, Calendar, MoreHorizontal } from 'lucide-react-native';
import { WarrantiesService } from '@/src/services/warranties';
import { FilterChips } from '@/src/components/FilterChips';
import { TypewriterTextInput } from '@/src/components/TypewriterTextInput';
import { SyncService } from '@/src/services/sync';

const categories = [
  { id: 'electronics', name: 'Electronics', icon: Smartphone, color: '#EBF4FF' },
  { id: 'automotive', name: 'Automotive', icon: Car, color: '#F0FDF4' },
  { id: 'furniture', name: 'Furniture', icon: Sofa, color: '#FEF3E2' },
  { id: 'appliances', name: 'Appliances', icon: Home, color: '#FDF2F8' },
  { id: 'fitness', name: 'Fitness', icon: Dumbbell, color: '#F0F9FF' },
  { id: 'tools', name: 'Tools', icon: Wrench, color: '#F5F3FF' },
  { id: 'jewelry', name: 'Jewelry', icon: Gem, color: '#ECFDF5' },
  { id: 'sports', name: 'Sports', icon: Trophy, color: '#FEF2F2' },
  { id: 'other', name: 'Other', icon: Package, color: '#F8FAFC' },
];

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

export default function WarrantyScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [warranties, setWarranties] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWarranties = async () => {
    setLoading(true);
    const isOnline = await SyncService.isOnline();
    
    if (isOnline) {
      const { data } = await WarrantiesService.getWarranties();
      if (data) {
        setWarranties(data);
        await SyncService.cacheData('warranties', data);
      }
    } else {
      const cachedData = await SyncService.getCachedData('warranties');
      if (cachedData) {
        setWarranties(cachedData);
      }
    }
    setLoading(false);
  };

  useFocusEffect(
    React.useCallback(() => {
      fetchWarranties();
      SyncService.processQueue(); // Sync pending items when tab is focused
    }, [])
  );

  useEffect(() => {
    // Periodic sync check
    const interval = setInterval(() => {
      SyncService.processQueue();
    }, 30000); // Every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const handleCategoryPress = (categoryId: string) => {
    router.push(`/add-warranty?category=${categoryId}`);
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

  const getStatusColor = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
    
    if (daysLeft < 0) return '#DC2626'; // expired
    if (daysLeft <= 7) return '#EA580C'; // expiring soon
    return '#059669'; // active
  };

  const getStatusText = (expiryDate: string) => {
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
    
    if (daysLeft < 0) return 'Expired';
    if (daysLeft <= 7) return 'Expiring';
    return 'Active';
  };

  const getWarrantyPreviewImage = (warranty: any) => {
    const imageDoc = warranty?.documents?.find((doc: any) => doc.document_type?.includes('image'));
    return imageDoc?.file_url || null;
  };

  const filteredWarranties = useMemo(() => {
    let filtered = warranties;

    if (filterType !== 'all') {
      const today = new Date();
      filtered = filtered.filter((warranty) => {
        const expiry = new Date(warranty.expiry_date);
        const daysLeft = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
        
        if (filterType === 'expired') return daysLeft < 0;
        if (filterType === 'expiring_soon') return daysLeft >= 0 && daysLeft <= 7;
        if (filterType === 'active') return daysLeft > 7;
        return true;
      });
    }

    const query = searchQuery.trim().toLowerCase();
    if (query) {
      filtered = filtered.filter((warranty) => {
        const title = (warranty.title || '').toLowerCase();
        const provider = (warranty.provider || '').toLowerCase();
        const category = (warranty.category || '').toLowerCase();
        return title.includes(query) || provider.includes(query) || category.includes(query);
      });
    }

    return filtered;
  }, [warranties, searchQuery, filterType]);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.title}>CheckMyWarranty</Text>
          <Text style={styles.subtitle}>Manage your product warranties</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity style={styles.headerButton} onPress={() => router.push('/warranty-list')}>
            <List size={24} color="#1F2937" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.headerButton} onPress={() => router.push('/warranty-calendar')}>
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
              placeholderText="Search warranties..."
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
            <Text style={styles.sectionTitle}>Add New Warranty</Text>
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
          <Text style={styles.sectionTitle}>Recent Warranties</Text>
          <FilterChips 
            options={[
              { id: 'all', label: 'All Warranties' },
              { id: 'active', label: 'Active' },
              { id: 'expiring_soon', label: 'Expiring Soon' },
              { id: 'expired', label: 'Expired' }
            ]} 
            selectedId={filterType} 
            onSelect={setFilterType} 
          />

          {loading ? (
            <ActivityIndicator size="large" color="#1F2937" style={{ marginTop: 20, marginBottom: 32 }} />
          ) : filteredWarranties.length > 0 ? (
            <ScrollView style={{ maxHeight: 312 }} nestedScrollEnabled showsVerticalScrollIndicator={true}>
              {filteredWarranties.map((warranty) => (
                <TouchableOpacity
                  key={warranty.id}
                  style={styles.warrantyCard}
                  onPress={() => handleWarrantyPress(warranty.id)}
                >
                  {getWarrantyPreviewImage(warranty) ? (
                    <Image source={{ uri: getWarrantyPreviewImage(warranty) }} style={styles.warrantyPreviewImage} />
                  ) : (
                    <View style={styles.warrantyIcon}>
                      <Package size={24} color="#6B7280" />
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
                    <View style={styles.warrantyFooter}>
                      <Text style={styles.warrantyExpiry}>
                        Expires: {new Date(warranty.expiry_date).toLocaleDateString()}
                      </Text>
                      <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(warranty.expiry_date)}15` }]}>
                        <Text style={[styles.statusText, { color: getStatusColor(warranty.expiry_date) }]}>
                          {getStatusText(warranty.expiry_date)}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          ) : (
            <Text style={styles.subtitle}>No warranties match your search.</Text>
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
});