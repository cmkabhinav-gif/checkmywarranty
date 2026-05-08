import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { Bell, Shield, CircleHelp as HelpCircle, FileText, Star, Share2, LogOut, ChevronRight, CreditCard as Edit, Camera } from 'lucide-react-native';
import { useAuthStore } from '@/src/store/authStore';
import { AuthService } from '@/src/services/auth';
import * as ImagePicker from 'expo-image-picker';
import { AccountService } from '@/src/services/account';

const menuItems = [
  {
    id: 'profile',
    title: 'Edit Profile',
    icon: Edit,
    color: '#2563EB',
    onPress: () => console.log('Edit Profile'),
  },
  {
    id: 'notifications',
    title: 'Notifications',
    icon: Bell,
    color: '#059669',
    onPress: () => console.log('Notifications'),
  },
  {
    id: 'privacy',
    title: 'Privacy & Security',
    icon: Shield,
    color: '#DC2626',
    onPress: () => console.log('Privacy'),
  },
  {
    id: 'help',
    title: 'Help & Support',
    icon: HelpCircle,
    color: '#7C3AED',
    onPress: () => console.log('Help'),
  },
  {
    id: 'terms',
    title: 'Terms & Conditions',
    icon: FileText,
    color: '#EA580C',
    onPress: () => console.log('Terms'),
  },
  {
    id: 'rate',
    title: 'Rate App',
    icon: Star,
    color: '#FBBF24',
    onPress: () => console.log('Rate App'),
  },
  {
    id: 'share',
    title: 'Share App',
    icon: Share2,
    color: '#06B6D4',
    onPress: () => console.log('Share App'),
  },
];

export default function AccountScreen() {
  const { session } = useAuthStore();
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(session?.user?.user_metadata?.full_name || '');
  const [password, setPassword] = useState('');
  const [pickedAvatar, setPickedAvatar] = useState<{ uri: string; name: string; type: string } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [stats, setStats] = useState({ warranties: 0, documents: 0, reminders: 0 });

  useEffect(() => {
    setFullName(session?.user?.user_metadata?.full_name || '');
  }, [session?.user?.user_metadata?.full_name]);

  useFocusEffect(
    React.useCallback(() => {
      const loadStats = async () => {
        const { data } = await AccountService.getStats();
        if (data) setStats(data);
      };
      loadStats();
    }, [])
  );

  const currentAvatar = useMemo(
    () =>
      pickedAvatar?.uri ||
      session?.user?.user_metadata?.avatar_url ||
      'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=150',
    [pickedAvatar?.uri, session?.user?.user_metadata?.avatar_url]
  );

  const displayName = fullName?.trim() || session?.user?.user_metadata?.full_name || session?.user?.email?.split('@')[0] || 'User';

  const handleLogout = async () => {
    useAuthStore.getState().setIsLoading(true);
    try {
      await AuthService.signOut();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      useAuthStore.getState().setSession(null);
      useAuthStore.getState().setRequirePasswordSetup(false);
      
      router.replace('/(auth)/login');
      
      setTimeout(() => {
        useAuthStore.getState().setIsLoading(false);
      }, 1500); // Show splash screen for 1.5 seconds during logout transition
    }
  };

  const handlePickProfileImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setPickedAvatar({
        uri: asset.uri,
        name: asset.fileName || `avatar_${Date.now()}.jpg`,
        type: asset.mimeType || 'image/jpeg',
      });
      if (!isEditing) setIsEditing(true);
    }
  };

  const handleSaveProfile = async () => {
    setIsSaving(true);
    const { error } = await AccountService.updateProfile({
      fullName,
      avatar: pickedAvatar,
    });
    setIsSaving(false);

    if (error) {
      Alert.alert('Error', error.message || 'Failed to update profile');
      return;
    }

    if (password.trim() !== '') {
      setIsUpdatingPassword(true);
      const { error: passError } = await AccountService.updatePassword(password);
      setIsUpdatingPassword(false);
      if (passError) {
        Alert.alert('Error', passError.message || 'Failed to update password');
        return;
      }
    }

    setIsEditing(false);
    setPickedAvatar(null);
    setPassword('');
    Alert.alert('Success', 'Profile updated successfully');
  };

  const handleEditMenuPress = () => {
    setIsEditing((prev) => !prev);
  };

  const resolvedMenuItems = menuItems.map((item) =>
    item.id === 'profile'
      ? { ...item, onPress: handleEditMenuPress }
      : item
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>My Account</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Profile Section */}
        <View style={styles.profileSection}>
          <View style={styles.profileCard}>
            <View style={styles.profileImageWrap}>
              <Image source={{ uri: currentAvatar }} style={styles.profileImage} />
              <TouchableOpacity style={styles.cameraButton} onPress={handlePickProfileImage}>
                <Camera size={14} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{displayName}</Text>
              <Text style={styles.profileEmail}>{session?.user?.email || 'user@example.com'}</Text>
              <Text style={styles.profileMember}>Member since {new Date(session?.user?.created_at || Date.now()).toLocaleDateString()}</Text>
            </View>
          </View>
          {isEditing && (
            <View style={styles.editCard}>
              <Text style={styles.inputLabel}>Full Name</Text>
              <TextInput
                style={styles.nameInput}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Enter full name"
              />
              <Text style={styles.inputLabel}>New Password (Optional)</Text>
              <TextInput
                style={styles.nameInput}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter new password"
                secureTextEntry
              />
              <TouchableOpacity style={styles.saveProfileButton} onPress={handleSaveProfile} disabled={isSaving || isUpdatingPassword}>
                {(isSaving || isUpdatingPassword) ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.saveProfileText}>Save Profile</Text>}
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Stats Section */}
        <View style={styles.statsSection}>
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.warranties}</Text>
              <Text style={styles.statLabel}>Warranties</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.documents}</Text>
              <Text style={styles.statLabel}>Documents</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statNumber}>{stats.reminders}</Text>
              <Text style={styles.statLabel}>Reminders</Text>
            </View>
          </View>
        </View>

        {/* Menu Section */}
        <View style={styles.menuSection}>
          {resolvedMenuItems.map((item) => {
            const IconComponent = item.icon;
            return (
              <TouchableOpacity
                key={item.id}
                style={styles.menuItem}
                onPress={item.onPress}
              >
                <View style={styles.menuItemLeft}>
                  <View style={[styles.menuIcon, { backgroundColor: `${item.color}20` }]}>
                    <IconComponent size={20} color={item.color} />
                  </View>
                  <Text style={styles.menuItemText}>{item.title}</Text>
                </View>
                <ChevronRight size={20} color="#9CA3AF" />
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Logout Section */}
        <View style={styles.logoutSection}>
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <LogOut size={20} color="#DC2626" />
            <Text style={styles.logoutButtonText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={styles.appInfoText}>CheckMyWarranty v1.0.0</Text>
          <Text style={styles.appInfoText}>© 2024 All rights reserved</Text>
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
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#1F2937',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  profileSection: {
    marginBottom: 24,
  },
  profileCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginRight: 16,
  },
  profileImageWrap: {
    marginRight: 16,
    position: 'relative',
  },
  cameraButton: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2563EB',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileInfo: {
    flex: 1,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 4,
  },
  profileEmail: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  profileMember: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  editCard: {
    marginTop: 12,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    padding: 12,
  },
  inputLabel: {
    fontSize: 13,
    color: '#6B7280',
    marginBottom: 6,
  },
  nameInput: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: '#1F2937',
    marginBottom: 10,
  },
  saveProfileButton: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    height: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveProfileText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  statsSection: {
    marginBottom: 32,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: '700',
    color: '#2563EB',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  menuSection: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  menuItemText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1F2937',
  },
  logoutSection: {
    marginBottom: 32,
  },
  logoutButton: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#FEE2E2',
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#DC2626',
  },
  appInfo: {
    alignItems: 'center',
    gap: 4,
  },
  appInfoText: {
    fontSize: 12,
    color: '#9CA3AF',
  },
});