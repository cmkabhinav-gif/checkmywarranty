import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  Alert,
  ActivityIndicator,
  Linking,
  Share as NativeShare,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { WarrantiesService } from '@/src/services/warranties';
import { PDFService } from '@/src/services/pdf';
import { SyncService } from '@/src/services/sync';
import { ArrowLeft, Share, CreditCard as Edit, Calendar, Package, DollarSign, MapPin, FileText } from 'lucide-react-native';

export default function WarrantyDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [warranty, setWarranty] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchWarranty = async () => {
      setLoading(true);
      const isOnline = await SyncService.isOnline();
      
      if (isOnline) {
        const { data } = await WarrantiesService.getWarrantyById(id as string);
        if (data) {
          setWarranty(data);
          await SyncService.cacheData(`warranty_${id}`, data);
        } else {
          Alert.alert('Error', 'Could not load warranty details');
          router.back();
        }
      } else {
        const cachedData = await SyncService.getCachedData(`warranty_${id}`);
        if (cachedData) {
          setWarranty(cachedData);
        } else {
          Alert.alert('Offline', 'No cached data available for this warranty.');
          router.back();
        }
      }
      setLoading(false);
    };

    if (id) fetchWarranty();
  }, [id]);

  const handleBack = () => {
    router.back();
  };

  const handleShare = () => {
    Alert.alert(
      'Share Warranty',
      'How would you like to share this warranty?',
      [
        {
          text: 'Share as Text',
          onPress: () => {
            NativeShare.share({
              message: `${warranty?.title} warranty (${warranty?.provider || ''}) expires on ${new Date(warranty?.expiry_date).toLocaleDateString()}.`,
              title: warranty?.title || 'Warranty Details',
            });
          },
        },
        { text: 'Export as PDF', onPress: () => PDFService.generateWarrantyPDF(warranty) },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleEdit = () => {
    Alert.alert(
      'Update Image',
      'Do you want to update the image/documents before editing details?',
      [
        {
          text: 'No',
          onPress: () =>
            router.push(
              `/add-warranty?mode=edit&id=${id}&category=${warranty?.category || 'other'}&updateImage=no`
            ),
        },
        {
          text: 'Yes',
          onPress: () =>
            router.push(
              `/add-warranty?mode=edit&id=${id}&category=${warranty?.category || 'other'}&updateImage=yes`
            ),
        },
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Warranty',
      'Are you sure you want to delete this warranty?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive', 
          onPress: async () => {
            const { error } = await WarrantiesService.deleteWarranty(id as string);
            if (!error) {
              router.replace('/(tabs)');
            } else {
              Alert.alert('Error', error.message || 'Failed to delete warranty');
            }
          }
        }
      ]
    );
  };

  const getStatusColor = (expiryDate: string) => {
    if (!expiryDate) return '#6B7280';
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
    
    if (daysLeft < 0) return '#DC2626'; // expired
    if (daysLeft < 30) return '#EA580C'; // expiring soon
    return '#059669'; // active
  };

  const getStatusText = (expiryDate: string) => {
    if (!expiryDate) return 'Unknown';
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysLeft = (expiry.getTime() - today.getTime()) / (1000 * 3600 * 24);
    
    if (daysLeft < 0) return 'Expired';
    if (daysLeft < 30) return 'Expiring';
    return 'Active';
  };

  const getDaysLeft = (expiryDate: string) => {
    if (!expiryDate) return null;
    const today = new Date();
    const expiry = new Date(expiryDate);
    return Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 3600 * 24));
  };

  if (loading || !warranty) {
    return (
      <SafeAreaView style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#1F2937" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Warranty Details</Text>
        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
          <Share size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.productCard}>
          {warranty.documents?.find((d: any) => d.document_type?.includes('image')) ? (
            <Image
              source={{ uri: warranty.documents.find((d: any) => d.document_type?.includes('image')).file_url }}
              style={styles.productImage}
            />
          ) : (
            <View style={styles.warrantyIcon}>
              <Package size={40} color="#6B7280" />
            </View>
          )}
          <View style={styles.productInfo}>
            <Text style={styles.productName}>{warranty.title}</Text>
            <Text style={styles.brandName}>{warranty.provider}</Text>
            <Text style={styles.category}>{warranty.category}</Text>
            <View style={[styles.statusBadge, { backgroundColor: `${getStatusColor(warranty.expiry_date)}20` }]}>
              <Text style={[styles.statusText, { color: getStatusColor(warranty.expiry_date) }]}>
                {getStatusText(warranty.expiry_date)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.timelineCard}>
          <Text style={styles.timelineTitle}>Warranty Timeline</Text>
          <Text style={styles.timelineValue}>
            {getDaysLeft(warranty.expiry_date) !== null
              ? getDaysLeft(warranty.expiry_date)! < 0
                ? `${Math.abs(getDaysLeft(warranty.expiry_date)!)} days overdue`
                : `${getDaysLeft(warranty.expiry_date)} days left`
              : 'Unknown timeline'}
          </Text>
          <Text style={styles.timelineSubtext}>
            Expires on {new Date(warranty.expiry_date).toLocaleDateString()}
          </Text>
        </View>

        <View style={styles.detailsSection}>
          <Text style={styles.sectionTitle}>Warranty Information</Text>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Calendar size={20} color="#6B7280" />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Purchase Date</Text>
                <Text style={styles.detailValue}>
                  {new Date(warranty.purchase_date).toLocaleDateString()}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Calendar size={20} color="#6B7280" />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Warranty Expires</Text>
                <Text style={styles.detailValue}>
                  {new Date(warranty.expiry_date).toLocaleDateString()}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {warranty.documents && warranty.documents.length > 0 && (
          <View style={styles.documentsSection}>
            <Text style={styles.sectionTitle}>Documents & Receipts</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.documentsScroll}>
              {warranty.documents.map((doc: any, index: number) => (
                <TouchableOpacity 
                  key={index} 
                  style={styles.documentItem}
                  onPress={() => Linking.openURL(doc.file_url)}
                >
                  {doc.document_type?.includes('image') ? (
                    <Image source={{ uri: doc.file_url }} style={styles.documentImage} />
                  ) : (
                    <View style={styles.documentPlaceholder}>
                      <FileText size={32} color="#6B7280" />
                      <Text style={styles.documentPlaceholderText}>PDF</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        {warranty.notes && (
          <View style={styles.notesSection}>
            <Text style={styles.notesTitle}>Notes</Text>
            <Text style={styles.notesText}>{warranty.notes}</Text>
          </View>
        )}

        <View style={styles.actionsSection}>
          <TouchableOpacity style={styles.editButton} onPress={handleEdit}>
            <Edit size={20} color="#2563EB" />
            <Text style={styles.editButtonText}>Edit Warranty</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <Text style={styles.deleteButtonText}>Delete Warranty</Text>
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
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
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
  productCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
  },
  warrantyIcon: {
    width: 80,
    height: 80,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  productImage: {
    width: 100,
    height: 100,
    borderRadius: 12,
    marginRight: 16,
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  brandName: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 4,
  },
  category: {
    fontSize: 14,
    color: '#9CA3AF',
    marginBottom: 12,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  documentsSection: {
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
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  timelineCard: {
    backgroundColor: '#EFF6FF',
    borderRadius: 16,
    padding: 18,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  timelineTitle: {
    fontSize: 14,
    color: '#1E40AF',
    fontWeight: '600',
    marginBottom: 4,
  },
  timelineValue: {
    fontSize: 22,
    color: '#1F2937',
    fontWeight: '700',
  },
  timelineSubtext: {
    marginTop: 4,
    fontSize: 13,
    color: '#6B7280',
  },
  documentsScroll: {
    flexDirection: 'row',
  },
  documentItem: {
    width: 120,
    height: 160,
    borderRadius: 12,
    backgroundColor: '#F3F4F6',
    marginRight: 12,
    overflow: 'hidden',
  },
  documentImage: {
    width: '100%',
    height: '100%',
  },
  documentPlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  documentPlaceholderText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6B7280',
    marginTop: 8,
  },
  detailsSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
  },
  detailRow: {
    marginBottom: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailText: {
    marginLeft: 12,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  notesSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 3,
  },
  notesTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
  },
  notesText: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 24,
  },
  actionsSection: {
    gap: 12,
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