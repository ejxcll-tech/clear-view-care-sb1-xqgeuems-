import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Switch,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Check, LogOut, User, Cloud, CloudOff } from 'lucide-react-native';
import { createClient } from '@supabase/supabase-js';
import { usePreferences } from '@/contexts/PreferencesContext';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!
);

type TextSize = 'small' | 'medium' | 'large';
type Contrast = 'standard' | 'high';

export default function SettingsScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const { textSize, contrast, setTextSize, setContrast, isLoading: prefsLoading } = usePreferences();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [cloudSyncEnabled, setCloudSyncEnabled] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    loadUserAndSettings();
  }, []);

  const loadUserAndSettings = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace('/auth/login');
        return;
      }

      setUser(user);

      const { data: profileData } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData) {
        setProfile(profileData);
        setCloudSyncEnabled(profileData.cloud_sync_enabled);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error loading settings:', error);
      setLoading(false);
    }
  };

  const toggleCloudSync = async (enabled: boolean) => {
    setCloudSyncEnabled(enabled);
    try {
      await supabase
        .from('user_profiles')
        .update({
          cloud_sync_enabled: enabled,
          last_sync_at: enabled ? new Date().toISOString() : null,
        })
        .eq('id', user.id);

      if (enabled) {
        const { data: updatedProfile } = await supabase
          .from('user_profiles')
          .select('*')
          .eq('id', user.id)
          .maybeSingle();
        setProfile(updatedProfile);
      }
    } catch (error) {
      console.error('Error toggling cloud sync:', error);
    }
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await supabase
        .from('user_profiles')
        .update({ last_sync_at: new Date().toISOString() })
        .eq('id', user.id);

      const { data: updatedProfile } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle();
      setProfile(updatedProfile);
    } catch (error) {
      console.error('Error syncing:', error);
    } finally {
      setSyncing(false);
    }
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
      router.replace('/auth/login');
    } catch (error) {
      console.error('Error logging out:', error);
    }
  };

  const textSizes = [
    { value: 'small' as TextSize, label: 'Small', fontSize: 16 },
    { value: 'medium' as TextSize, label: 'Medium', fontSize: 18 },
    { value: 'large' as TextSize, label: 'Large', fontSize: 22 },
  ];

  const contrastModes = [
    { value: 'standard' as Contrast, label: 'Standard' },
    { value: 'high' as Contrast, label: 'High Contrast' },
  ];

  if (loading || prefsLoading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading settings...</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={isDesktop && styles.scrollContentDesktop}>
      <View style={styles.header}>
        <Text style={styles.title}>Reading Settings</Text>
        <Text style={styles.subtitle}>
          Make the app easier to read for you
        </Text>
      </View>

      {user && (
        <View style={styles.section}>
          <View style={styles.profileHeader}>
            <View style={styles.profileIconContainer}>
              <User size={32} color="#2563eb" strokeWidth={2} />
            </View>
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>
                {profile?.full_name || 'User'}
              </Text>
              <Text style={styles.profileEmail}>{user.email}</Text>
            </View>
          </View>
        </View>
      )}

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Text Size</Text>
        <Text style={styles.helperText}>
          Pick the size that feels comfortable for your eyes.
        </Text>

        <View style={styles.optionsContainer}>
          {textSizes.map((size) => (
            <TouchableOpacity
              key={size.value}
              style={[
                styles.optionButton,
                textSize === size.value && styles.optionButtonSelected,
              ]}
              onPress={() => setTextSize(size.value)}
              activeOpacity={0.7}>
              <View style={styles.optionContent}>
                <Text
                  style={[
                    styles.optionLabel,
                    { fontSize: size.fontSize },
                    textSize === size.value && styles.optionLabelSelected,
                  ]}>
                  {size.label}
                </Text>
                {textSize === size.value && (
                  <Check size={24} color="#2563eb" strokeWidth={2} />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Screen Contrast</Text>
        <Text style={styles.helperText}>
          High contrast can make words easier to see.
        </Text>

        <View style={styles.optionsContainer}>
          {contrastModes.map((mode) => (
            <TouchableOpacity
              key={mode.value}
              style={[
                styles.optionButton,
                contrast === mode.value && styles.optionButtonSelected,
              ]}
              onPress={() => setContrast(mode.value)}
              activeOpacity={0.7}>
              <View style={styles.optionContent}>
                <Text
                  style={[
                    styles.optionLabel,
                    contrast === mode.value && styles.optionLabelSelected,
                  ]}>
                  {mode.label}
                </Text>
                {contrast === mode.value && (
                  <Check size={24} color="#2563eb" strokeWidth={2} />
                )}
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {user && (
        <>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cloud Sync</Text>
            <Text style={styles.helperText}>
              Save your documents and settings to the cloud so you can access them on any device.
            </Text>

            <View style={styles.syncToggleContainer}>
              <View style={styles.syncToggleLabel}>
                {cloudSyncEnabled ? (
                  <Cloud size={24} color="#2563eb" strokeWidth={2} />
                ) : (
                  <CloudOff size={24} color="#6b7280" strokeWidth={2} />
                )}
                <View>
                  <Text style={styles.syncToggleText}>
                    {cloudSyncEnabled ? 'Cloud Sync On' : 'Cloud Sync Off'}
                  </Text>
                  {profile?.last_sync_at && cloudSyncEnabled && (
                    <Text style={styles.lastSyncText}>
                      Last synced: {new Date(profile.last_sync_at).toLocaleString()}
                    </Text>
                  )}
                </View>
              </View>
              <Switch
                value={cloudSyncEnabled}
                onValueChange={toggleCloudSync}
                trackColor={{ false: '#d1d5db', true: '#bfdbfe' }}
                thumbColor={cloudSyncEnabled ? '#2563eb' : '#f3f4f6'}
              />
            </View>

            {cloudSyncEnabled && (
              <TouchableOpacity
                style={[styles.syncButton, syncing && styles.syncButtonDisabled]}
                onPress={handleManualSync}
                disabled={syncing}
                activeOpacity={0.7}>
                {syncing ? (
                  <ActivityIndicator color="#2563eb" />
                ) : (
                  <>
                    <Cloud size={24} color="#2563eb" strokeWidth={2} />
                    <Text style={styles.syncButtonText}>Sync Now</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.section}>
            <TouchableOpacity
              style={styles.logoutButton}
              onPress={handleLogout}
              activeOpacity={0.7}>
              <LogOut size={24} color="#dc2626" strokeWidth={2} />
              <Text style={styles.logoutButtonText}>Sign Out</Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          You can change these settings anytime.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollContentDesktop: {
    alignItems: 'center',
    paddingBottom: 40,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    gap: 16,
  },
  loadingText: {
    fontSize: 18,
    color: '#6b7280',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 24,
    backgroundColor: '#ffffff',
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#6b7280',
    lineHeight: 27,
  },
  section: {
    marginHorizontal: 24,
    marginTop: 24,
    padding: 24,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    width: '100%',
    maxWidth: 800,
    alignSelf: 'center',
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  profileIconContainer: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#eff6ff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileInfo: {
    flex: 1,
    gap: 4,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  profileEmail: {
    fontSize: 16,
    color: '#6b7280',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  helperText: {
    fontSize: 16,
    color: '#6b7280',
    lineHeight: 24,
    marginBottom: 20,
  },
  optionsContainer: {
    gap: 12,
  },
  optionButton: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 20,
    borderWidth: 2,
    borderColor: '#e5e7eb',
  },
  optionButtonSelected: {
    backgroundColor: '#eff6ff',
    borderColor: '#2563eb',
  },
  optionContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  optionLabel: {
    fontSize: 18,
    fontWeight: '600',
    color: '#374151',
  },
  optionLabelSelected: {
    color: '#2563eb',
  },
  syncToggleContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  syncToggleLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  syncToggleText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  lastSyncText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 4,
  },
  syncButton: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    marginTop: 16,
    borderWidth: 2,
    borderColor: '#2563eb',
  },
  syncButtonDisabled: {
    backgroundColor: '#f3f4f6',
    borderColor: '#d1d5db',
  },
  syncButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2563eb',
  },
  logoutButton: {
    backgroundColor: '#fef2f2',
    borderRadius: 12,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 2,
    borderColor: '#fecaca',
  },
  logoutButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#dc2626',
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
  },
});
