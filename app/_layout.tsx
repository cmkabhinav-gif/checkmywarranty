import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { View, Image, Text } from 'react-native';
import { supabase } from '@/src/services/supabase';
import { useAuthStore } from '@/src/store/authStore';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useFrameworkReady();
  const { session, setSession, isLoading, setIsLoading, requirePasswordSetup } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session }, error }) => {
      if (error) {
        console.error('Session error:', error.message);
        supabase.auth.signOut(); // Clear invalid tokens
        setSession(null);
      } else {
        setSession(session);
      }
      setIsLoading(false);
      SplashScreen.hideAsync();
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';
    const inOnboarding = segments[0] === 'onboarding';

    // Force: Splash/Onboarding -> Login -> Tabs.
    if (!session && !inAuthGroup && !inOnboarding) {
      router.replace('/(auth)/login');
      return;
    }

    if (session && (inAuthGroup || inOnboarding)) {
      if (!requirePasswordSetup) {
        router.replace('/(tabs)');
      }
    }
  }, [session, isLoading, segments, requirePasswordSetup]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#ffffff', alignItems: 'center', justifyContent: 'center' }}>
        <Image 
          source={require('../CMW logos/CMW-Transparent.png')}
          style={{ width: 360, height: 180 }}
          resizeMode="contain"
        />
      </View>
    );
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="onboarding" />
        <Stack.Screen name="add-warranty" />
        <Stack.Screen name="add-vault-item" />
        <Stack.Screen name="add-reminder" />
        <Stack.Screen name="warranty-details" />
        <Stack.Screen name="vault-details" />
        <Stack.Screen name="reminder-details" />
        <Stack.Screen name="document-scanner" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}