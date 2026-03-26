import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFrameworkReady } from '@/hooks/useFrameworkReady';
import { PreferencesProvider } from '@/contexts/PreferencesContext';

export default function RootLayout() {
  useFrameworkReady();

  return (
    <PreferencesProvider>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="auth/login" />
        <Stack.Screen name="upload" />
        <Stack.Screen name="process" />
        <Stack.Screen name="document/[id]" />
        <Stack.Screen name="+not-found" />
      </Stack>
      <StatusBar style="auto" />
    </PreferencesProvider>
  );
}
