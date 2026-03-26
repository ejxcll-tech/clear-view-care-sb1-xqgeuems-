import { View, Text, TouchableOpacity, StyleSheet, ScrollView, useWindowDimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { Upload, BookmarkCheck, FileText, Sparkles, Settings } from 'lucide-react-native';

export default function HomeScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;

  return (
    <ScrollView style={styles.container} contentContainerStyle={[styles.scrollContent, isDesktop && styles.scrollContentDesktop]}>
      <View style={styles.hero}>
        <View style={styles.heroIcon}>
          <FileText size={48} color="#2563eb" strokeWidth={2} />
        </View>
        <Text style={styles.title}>Document Simplifier</Text>
        <Text style={styles.subtitle}>
          Transform complex documents into clear, easy-to-understand text
        </Text>
      </View>

      <View style={[styles.features, isDesktop && styles.featuresDesktop]}>
        <View style={[styles.feature, isDesktop && styles.featureDesktop]}>
          <View style={styles.featureIcon}>
            <Sparkles size={24} color="#2563eb" strokeWidth={2} />
          </View>
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>AI-Powered Simplification</Text>
            <Text style={styles.featureText}>
              Advanced AI breaks down complex language into simple, accessible terms
            </Text>
          </View>
        </View>

        <View style={[styles.feature, isDesktop && styles.featureDesktop]}>
          <View style={styles.featureIcon}>
            <FileText size={24} color="#2563eb" strokeWidth={2} />
          </View>
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>Multiple Document Types</Text>
            <Text style={styles.featureText}>
              Works with legal, medical, financial, and general documents
            </Text>
          </View>
        </View>

        <View style={[styles.feature, isDesktop && styles.featureDesktop]}>
          <View style={styles.featureIcon}>
            <Settings size={24} color="#2563eb" strokeWidth={2} />
          </View>
          <View style={styles.featureContent}>
            <Text style={styles.featureTitle}>Customizable Levels</Text>
            <Text style={styles.featureText}>
              Choose from basic, intermediate, or advanced simplification
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.push('/upload')}
          activeOpacity={0.8}>
          <Upload size={28} color="#ffffff" strokeWidth={2} />
          <Text style={styles.primaryButtonText}>Simplify a Document</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.push('/(tabs)/saved')}
          activeOpacity={0.8}>
          <BookmarkCheck size={24} color="#2563eb" strokeWidth={2} />
          <Text style={styles.secondaryButtonText}>View Saved Documents</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>
          Empowering everyone to understand important documents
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
  scrollContent: {
    flexGrow: 1,
  },
  scrollContentDesktop: {
    alignItems: 'center',
  },
  hero: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 40,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    width: '100%',
    maxWidth: 1200,
  },
  heroIcon: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#6b7280',
    lineHeight: 27,
    textAlign: 'center',
    maxWidth: 400,
  },
  features: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 24,
    gap: 20,
    width: '100%',
    maxWidth: 1200,
  },
  featuresDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  feature: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  featureDesktop: {
    flex: 1,
    minWidth: 280,
    maxWidth: 380,
  },
  featureIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    backgroundColor: '#eff6ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureContent: {
    flex: 1,
    gap: 4,
  },
  featureTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  featureText: {
    fontSize: 15,
    color: '#6b7280',
    lineHeight: 22,
  },
  actions: {
    paddingHorizontal: 24,
    paddingTop: 16,
    gap: 16,
    width: '100%',
    maxWidth: 1200,
    alignItems: 'center',
  },
  primaryButton: {
    flexDirection: 'row',
    backgroundColor: '#2563eb',
    borderRadius: 16,
    paddingVertical: 20,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    shadowColor: '#2563eb',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
    width: '100%',
    maxWidth: 480,
  },
  primaryButtonText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  secondaryButton: {
    flexDirection: 'row',
    backgroundColor: '#ffffff',
    borderRadius: 16,
    paddingVertical: 18,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 2,
    borderColor: '#e5e7eb',
    width: '100%',
    maxWidth: 480,
  },
  secondaryButtonText: {
    fontSize: 17,
    fontWeight: '600',
    color: '#2563eb',
  },
  footer: {
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 40,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});
