import { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { supabase } from '@/src/services/supabase';
import { useAuthStore } from '@/src/store/authStore';

export default function RootLayout() {
  useFrameworkReady();
  const { session, setSession, isLoading, setIsLoading } = useAuthStore();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setIsLoading(false);
    });

    supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });
  }, []);

  useEffect(() => {
    if (isLoading) return;

    const inAuthGroup = segments[0] === '(auth)';

    // Keep app browseable without login; only redirect signed-in users away from auth pages.
    if (session && inAuthGroup) {
      // Redirect away from the sign-in page.
      router.replace('/(tabs)');
    }
  }, [session, isLoading, segments]);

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