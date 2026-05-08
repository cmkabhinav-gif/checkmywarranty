import React, { useState, useRef, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, Image, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthService } from '@/src/services/auth';
import { useAuthStore } from '@/src/store/authStore';
import { Mail, KeyRound, Lock } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'EMAIL' | 'OTP' | 'PASSWORD' | 'SET_PASSWORD'>('EMAIL');
  const [loading, setLoading] = useState(false);
  const { setRequirePasswordSetup } = useAuthStore();
  const router = useRouter();

  const [showSplash, setShowSplash] = useState(true);
  const splashFadeAnim = useRef(new Animated.Value(0)).current;
  const splashScaleAnim = useRef(new Animated.Value(0.92)).current;
  const splashLine1Anim = useRef(new Animated.Value(0)).current;
  const splashLine2Anim = useRef(new Animated.Value(0)).current;
  const splashLine3Anim = useRef(new Animated.Value(0)).current;

  const playSplashAnimation = () => {
    setShowSplash(true);
    splashFadeAnim.setValue(0);
    splashScaleAnim.setValue(0.92);
    splashLine1Anim.setValue(0);
    splashLine2Anim.setValue(0);
    splashLine3Anim.setValue(0);

    Animated.sequence([
      Animated.parallel([
        Animated.timing(splashFadeAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
        Animated.timing(splashScaleAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ]),
      Animated.timing(splashLine1Anim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(splashLine2Anim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.timing(splashLine3Anim, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();

    setTimeout(() => {
      setShowSplash(false);
    }, 4000);
  };

  useEffect(() => {
    playSplashAnimation();
  }, []);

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
    setRequirePasswordSetup(true);
    const { error, data } = await AuthService.verifyOtp(email, otp);
    setLoading(false);
    
    if (error) {
      setRequirePasswordSetup(false);
      Alert.alert('Error', error.message);
    } else {
      setPassword('');
      setStep('SET_PASSWORD');
    }
  };

  const handleSetPassword = async () => {
    if (!password) {
      setRequirePasswordSetup(false);
      router.replace('/(tabs)');
      return;
    }
    setLoading(true);
    const { error } = await AuthService.updatePassword(password);
    setLoading(false);
    
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      Alert.alert('Success', 'Password has been set successfully!');
      setRequirePasswordSetup(false);
      router.replace('/(tabs)');
    }
  };

  const handlePasswordLogin = async () => {
    if (!email || !password) return;
    const normalized = email.toLowerCase().trim();

    setLoading(true);
    const loginEmail = normalized;
    await AuthService.signOut();
    const { error } = await AuthService.signInWithPassword(loginEmail, password);
    setLoading(false);
    
    if (error) {
      Alert.alert('Error', error.message);
    } else {
      router.replace('/(tabs)');
    }
  };

  if (showSplash) {
    return (
      <View style={{ flex: 1, backgroundColor: '#FFFFFF', justifyContent: 'center', alignItems: 'center' }}>
        <Animated.Image
          source={require('../../CMW logos/CMW-Transparent.png')}
          style={[
            { width: 360, height: 180 },
            {
              opacity: splashFadeAnim,
              transform: [{ scale: splashScaleAnim }],
            },
          ]}
          resizeMode="contain"
        />
        <View style={{ marginTop: 20, alignItems: 'center', gap: 8 }}>
          <Animated.Text style={{ fontSize: 16, color: '#4B5563', fontWeight: '500', textAlign: 'center', opacity: splashLine1Anim }}>Never lose a bill.</Animated.Text>
          <Animated.Text style={{ fontSize: 16, color: '#4B5563', fontWeight: '500', textAlign: 'center', opacity: splashLine2Anim }}>Smart reminders, zero stress.</Animated.Text>
          <Animated.Text style={{ fontSize: 16, color: '#4B5563', fontWeight: '500', textAlign: 'center', opacity: splashLine3Anim }}>Store every document in your pocket.</Animated.Text>
        </View>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#F8FAFC', '#FFFFFF']}
        style={styles.background}
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={playSplashAnimation} activeOpacity={0.8}>
            <Image 
              source={require('../../CMW logos/CMW-Transparent.png')}
              style={{ width: 360, height: 180, marginBottom: 24 }}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>

        <View style={styles.content}>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>
            {step === 'EMAIL' ? 'Sign in to access your warranty vault' : 
             step === 'OTP' ? `Enter the code sent to ${email}` : 
             step === 'SET_PASSWORD' ? 'Set a password for next time (optional)' : 
             'Enter your password'}
          </Text>

          <View style={styles.form}>
            {step === 'EMAIL' ? (
              <View style={styles.inputContainer}>
                <Mail color="#6B7280" size={20} style={styles.icon} />
                <TextInput
                  style={styles.input}
                  placeholder="Email"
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
            ) : step === 'SET_PASSWORD' ? (
              <View style={styles.inputContainer}>
                <Lock color="#6B7280" size={20} style={styles.icon} />
                <TextInput
                  style={styles.input}
                  placeholder="New Password (optional)"
                  placeholderTextColor="#9CA3AF"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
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
              onPress={step === 'EMAIL' ? handleSendOtp : step === 'OTP' ? handleVerifyOtp : step === 'SET_PASSWORD' ? handleSetPassword : handlePasswordLogin}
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
                    {step === 'EMAIL' ? 'Send OTP' : 
                     step === 'OTP' ? 'Verify OTP & Sign In' : 
                     step === 'SET_PASSWORD' ? (password ? 'Save Password & Continue' : 'Skip & Continue') : 
                     'Sign In'}
                  </Text>
                )}
              </LinearGradient>
            </TouchableOpacity>

            {step === 'EMAIL' && (
              <TouchableOpacity style={styles.backButton} onPress={() => setStep('PASSWORD')}>
                <Text style={styles.backButtonText}>Sign in with Password</Text>
              </TouchableOpacity>
            )}
            
            {(step === 'OTP' || step === 'PASSWORD' || step === 'SET_PASSWORD') && (
               <TouchableOpacity style={styles.backButton} onPress={() => {
                 if (step === 'SET_PASSWORD') {
                   setRequirePasswordSetup(false);
                   router.replace('/(tabs)');
                 } else {
                   setStep('EMAIL');
                 }
               }}>
                 <Text style={styles.backButtonText}>{step === 'SET_PASSWORD' ? 'Skip' : 'Back to Email'}</Text>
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
    width: 120,
    height: 120,
    marginBottom: 20,
  },
  cmwLogoBox: {
    width: 100,
    height: 100,
    backgroundColor: '#1E3A8A',
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
    shadowColor: '#1E3A8A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.3,
    shadowRadius: 16,
    elevation: 8,
  },
  cmwLogoText: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
    letterSpacing: 2,
  },
  cmwLogoSubText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1F2937',
    letterSpacing: 0.5,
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

});
