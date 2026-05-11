import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  Share as NativeShare,
  Image,
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Share, CreditCard as Edit, FileText, Folder, Tag } from 'lucide-react-native';
import { VaultService } from '@/src/services/vault';
import { PDFService } from '@/src/services/pdf';

export default function VaultDetailsScreen() {
  const { id } = useLocalSearchParams();
  const [document, setDocument] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDocument = async () => {
      if (!id) return;
      setLoading(true);
      const { data, error } = await VaultService.getVaultDocumentById(id as string);
      if (error || !data) {
        Alert.alert('Error', 'Could not load document details.');
        router.back();
      } else {
        setDocument(data);
      }
      setLoading(false);
    };
    fetchDocument();
  }, [id]);

  const handleBack = () => {
    router.back();
  };

  const handleShare = () => {
    Alert.alert(
      'Share Document',
      'How would you like to share this document?',
      [
        {
          text: 'Share as Text',
          onPress: () => {
            NativeShare.share({
              title: displayName,
              message: document?.file_url || 'Vault document',
            });
          },
        },
        {
          text: 'Export as PDF',
          onPress: () => PDFService.generateVaultPDF(document, displayName),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleEdit = () => {
    Alert.alert(
      'Update File',
      'Do you want to update the file/image before editing details?',
      [
        {
          text: 'No',
          onPress: () => router.push(`/add-vault-item?mode=edit&id=${id}&updateImage=no`),
        },
        {
          text: 'Yes',
          onPress: () => router.push(`/add-vault-item?mode=edit&id=${id}&updateImage=yes`),
        },
      ]
    );
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Document',
      'Are you sure you want to delete this document?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await VaultService.deleteVaultDocument(id as string);
            if (error) {
              Alert.alert('Error', error.message || 'Delete failed');
            } else {
              router.replace('/(tabs)/vault');
            }
          },
        }
      ]
    );
  };

  if (loading || !document) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={[styles.scrollContent, { justifyContent: 'center', alignItems: 'center', flex: 1 }]}>
          <ActivityIndicator size="large" color="#1F2937" />
        </View>
      </SafeAreaView>
    );
  }

  const isImageDocument = document.document_type?.includes('image');
  const fileName = document.file_url?.split('/').pop() || 'Document';
  const [prefixedName] = fileName.split('__');
  const displayName = fileName.includes('__') && prefixedName
    ? prefixedName
        .split('-')
        .filter(Boolean)
        .map((part: string) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ')
    : fileName.replace(/^\d+_/, '');

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={handleBack}>
          <ArrowLeft size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>Document Details</Text>
        <TouchableOpacity style={styles.shareButton} onPress={handleShare}>
          <Share size={24} color="#1F2937" />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.documentCard}>
          {isImageDocument ? (
            <Image source={{ uri: document.file_url }} style={styles.previewImage} />
          ) : (
            <View style={styles.documentIcon}>
              <FileText size={48} color="#6B7280" />
            </View>
          )}
          <Text style={styles.documentName}>{displayName}</Text>
          <Text style={styles.documentType}>
            {(document.document_type || 'FILE').replace('application/', '').toUpperCase()} • Vault
          </Text>
        </View>

        <View style={styles.detailsSection}>
          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <FileText size={20} color="#6B7280" />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Category</Text>
                <Text style={styles.detailValue}>Vault Document</Text>
              </View>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Folder size={20} color="#6B7280" />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Folder</Text>
                <Text style={styles.detailValue}>Vault</Text>
              </View>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailItem}>
              <Tag size={20} color="#6B7280" />
              <View style={styles.detailText}>
                <Text style={styles.detailLabel}>Tags</Text>
                <View style={styles.tagsContainer}>
                  <View style={styles.tag}>
                    <Text style={styles.tagText}>
                      {(document.document_type || 'file').split('/')[0]}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>

        <View style={styles.descriptionSection}>
          <Text style={styles.descriptionTitle}>Created</Text>
          <Text style={styles.descriptionText}>{new Date(document.created_at).toLocaleString()}</Text>
        </View>

        <View style={styles.actionsSection}>
          <TouchableOpacity style={styles.editButton} onPress={handleEdit}>
            <Edit size={20} color="#2563EB" />
            <Text style={styles.editButtonText}>Edit Document</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.exportButton} onPress={() => PDFService.generateVaultPDF(document, displayName)}>
            <FileText size={20} color="#7C3AED" />
            <Text style={styles.exportButtonText}>Export as PDF</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
            <Text style={styles.deleteButtonText}>Delete Document</Text>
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
  documentCard: {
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
  documentIcon: {
    width: 80,
    height: 80,
    backgroundColor: '#F3F4F6',
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  previewImage: {
    width: 80,
    height: 80,
    borderRadius: 16,
    marginBottom: 16,
  },
  documentName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  documentType: {
    fontSize: 14,
    color: '#6B7280',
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
  exportButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#7C3AED',
  },
  exportButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#7C3AED',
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