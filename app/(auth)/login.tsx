import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Image } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthService } from '@/src/services/auth';
import { Mail, KeyRound, Lock } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useAuthStore } from '@/src/store/authStore';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'EMAIL' | 'OTP' | 'PASSWORD'>('EMAIL');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const setSession = useAuthStore(state => state.setSession);

  const handleSendOtp = async () => {
    if (!email) return;
    setLoading(true);
    const { error } = await AuthService.sendOtp(email);
    setLoading(false);
    
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      setStep('OTP');
    }
  };

  const handleVerifyOtp = async () => {
    if (!otp) return;
    setLoading(true);
    const { error, data } = await AuthService.verifyOtp(email, otp);
    setLoading(false);
    
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      router.replace('/(tabs)');
    }
  };

  const handlePasswordLogin = async () => {
    if (!email || !password) return;

    // Admin quick login: username=admin, password=admin
    if ((email.toLowerCase() === 'admin' || email.toLowerCase() === 'admin@admin.com') && password === 'admin') {
      setSession({
        access_token: 'mock-admin-token',
        refresh_token: 'mock-admin-refresh',
        expires_in: 3600,
        expires_at: Math.floor(Date.now() / 1000) + 3600,
        token_type: 'bearer',
        user: {
          id: '8bfad1fb-ba2b-4e98-a76d-3de424cb8485', // Valid Supabase Auth ID
          aud: 'authenticated',
          role: 'authenticated',
          email: 'admin@admin.com',
          phone: '',
          app_metadata: {},
          user_metadata: { full_name: 'Admin' },
          identities: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }
      });
      router.replace('/(tabs)');
      return;
    }

    setLoading(true);
    const { error } = await AuthService.signInWithPassword(email, password);
    setLoading(false);
    
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleAdminQuickLogin = () => {
    setSession({
      access_token: 'mock-admin-token',
      refresh_token: 'mock-admin-refresh',
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      token_type: 'bearer',
      user: {
        id: '8bfad1fb-ba2b-4e98-a76d-3de424cb8485',
        aud: 'authenticated',
        role: 'authenticated',
        email: 'admin@admin.com',
        phone: '',
        app_metadata: {},
        user_metadata: { full_name: 'Admin' },
        identities: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
    } as any);
    router.replace('/(tabs)');
  };

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#F8FAFC', '#FFFFFF']}
        style={styles.background}
      >
        <View style={styles.header}>
          <Image 
            source={require('../../assets/images/icon.png')}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>
            {step === 'EMAIL' ? 'Sign in to access your warranty vault' : step === 'OTP' ? `Enter the code sent to ${email}` : 'Enter your password'}
          </Text>

          <View style={styles.form}>
            {step === 'EMAIL' ? (
              <View style={styles.inputContainer}>
                <Mail color="#6B7280" size={20} style={styles.icon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email or Username (admin)"
                  placeholderTextColor="#9CA3AF"
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                />
              </View>
            ) : step === 'OTP' ? (
              <View style={styles.inputContainer}>
                <KeyRound color="#6B7280" size={20} style={styles.icon} />
                <TextInput
                  style={styles.input}
                  placeholder="One-Time Password"
                  placeholderTextColor="#9CA3AF"
                  value={otp}
                  onChangeText={setOtp}
                  keyboardType="number-pad"
                />
              </View>
            ) : (
              <View style={styles.inputContainer}>
                <Lock color="#6B7280" size={20} style={styles.icon} />
                <TextInput
                  style={styles.input}
                  placeholder="Password"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                />
              </View>
            )}

            <TouchableOpacity 
              style={styles.buttonContainer} 
              onPress={step === 'EMAIL' ? handleSendOtp : step === 'OTP' ? handleVerifyOtp : handlePasswordLogin}
              disabled={loading}
            >
              <LinearGradient
                colors={['#272E71', '#1E3A8A']}
                style={styles.buttonGradient}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.buttonText}>
                    {step === 'EMAIL' ? 'Send OTP' : step === 'OTP' ? 'Verify OTP & Sign In' : 'Sign In'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {step === 'EMAIL' && (
              <>
                <TouchableOpacity style={styles.backButton} onPress={() => setStep('PASSWORD')}>
                  <Text style={styles.backButtonText}>Sign in with Password</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.adminButton} onPress={handleAdminQuickLogin}>
                  <Text style={styles.adminButtonText}>Admin Quick Login (admin / admin)</Text>
                </TouchableOpacity>
              </>
            )}
            
            {(step === 'OTP' || step === 'PASSWORD') && (
               <TouchableOpacity style={styles.backButton} onPress={() => setStep('EMAIL')}>
                 <Text style={styles.backButtonText}>Back to Email</Text>
               </TouchableOpacity>
            )}
          </View>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  background: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 40,
    paddingBottom: 20,
  },
  logo: {
    width: 160,
    height: 50,
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 32,
    textAlign: 'center',
  },
  form: {
    gap: 16,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  icon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#1F2937',
    fontSize: 16,
  },
  buttonContainer: {
    marginTop: 8,
    width: '100%',
  },
  buttonGradient: {
    borderRadius: 12,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  backButton: {
    alignItems: 'center',
    marginTop: 16,
  },
  backButtonText: {
    color: '#272E71',
    fontSize: 16,
    fontWeight: '500',
  },
  adminButton: {
    alignItems: 'center',
    marginTop: 8,
  },
  adminButtonText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '600',
  },
});
