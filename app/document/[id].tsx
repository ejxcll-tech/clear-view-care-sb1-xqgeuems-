import { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Platform,
  Modal,
  useWindowDimensions,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Volume2, VolumeX, Save, Hop as Home, CircleCheck as CheckCircle, X, BookOpen, FileText, Table, PenLine } from 'lucide-react-native';
import * as Speech from 'expo-speech';
import { createClient } from '@supabase/supabase-js';
import GlossaryBottomSheet from '@/components/GlossaryBottomSheet';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!
);

interface GlossaryTerm {
  term: string;
  definition: string;
  example: string;
}

interface LayoutInfo {
  hasHandwriting?: boolean;
  hasTables?: boolean;
  hasColumns?: boolean;
  sections?: Array<{
    type: string;
    content: string;
  }>;
}

interface DocumentData {
  id: string;
  title: string;
  simplified_summary: string;
  key_points: string[];
  important_actions: Array<{ action: string; deadline: string }>;
  glossary?: GlossaryTerm[];
  layout_info?: LayoutInfo;
}

export default function DocumentScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [document, setDocument] = useState<DocumentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [currentSection, setCurrentSection] = useState<string | null>(null);
  const [explainModalVisible, setExplainModalVisible] = useState(false);
  const [selectedText, setSelectedText] = useState('');
  const [isPaused, setIsPaused] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [glossaryVisible, setGlossaryVisible] = useState(false);
  const [selectedGlossaryTerm, setSelectedGlossaryTerm] = useState<GlossaryTerm | null>(null);

  useEffect(() => {
    checkAuthAndLoad();

    return () => {
      if (speaking) {
        Speech.stop();
      }
    };
  }, [params.id]);

  const checkAuthAndLoad = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/auth/login');
      return;
    }
    setUser(user);
    loadDocument();
  };

  const loadDocument = async () => {
    try {
      const { data, error } = await supabase
        .from('documents')
        .select('*')
        .eq('id', params.id)
        .maybeSingle();

      if (error) throw error;
      if (!data) {
        router.replace('/(tabs)');
        return;
      }

      setDocument(data);
    } catch (error) {
      console.error('Error loading document:', error);
      router.replace('/(tabs)');
    } finally {
      setLoading(false);
    }
  };

  const handleSpeak = async (text: string, section: string) => {
    if (Platform.OS === 'web') {
      return;
    }

    if (speaking && currentSection === section) {
      Speech.stop();
      setSpeaking(false);
      setCurrentSection(null);
      setIsPaused(false);
    } else {
      if (speaking) {
        Speech.stop();
      }

      setSpeaking(true);
      setCurrentSection(section);
      setIsPaused(false);

      Speech.speak(text, {
        rate: 0.85,
        pitch: 1.0,
        onDone: () => {
          setSpeaking(false);
          setCurrentSection(null);
          setIsPaused(false);
        },
        onStopped: () => {
          setSpeaking(false);
          setCurrentSection(null);
          setIsPaused(false);
        },
        onError: () => {
          setSpeaking(false);
          setCurrentSection(null);
          setIsPaused(false);
        },
      });
    }
  };

  const handlePauseResume = async () => {
    if (Platform.OS === 'web') {
      return;
    }

    if (isPaused) {
      Speech.resume();
      setIsPaused(false);
    } else {
      Speech.pause();
      setIsPaused(true);
    }
  };

  const handleStopSpeaking = () => {
    if (Platform.OS === 'web') {
      return;
    }

    Speech.stop();
    setSpeaking(false);
    setCurrentSection(null);
    setIsPaused(false);
  };

  const getSectionText = (section: 'summary' | 'points' | 'actions'): string => {
    if (!document) return '';

    switch (section) {
      case 'summary':
        return document.simplified_summary;
      case 'points':
        return document.key_points.join('. ');
      case 'actions':
        return document.important_actions
          .map((a) => `${a.action}. Deadline: ${a.deadline}`)
          .join('. ');
      default:
        return '';
    }
  };

  const handleTextPress = (text: string) => {
    setSelectedText(text);
    setExplainModalVisible(true);
  };

  const getSimplifiedExplanation = (text: string): string => {
    if (text.toLowerCase().includes('late fee')) {
      return 'A late fee is extra money you have to pay when you pay something after the due date. For example, if your rent is $500 and due on the 5th, but you pay on the 10th, you might pay $25 more as a late fee.';
    }

    const words = text.split(' ');
    if (words.length > 10) {
      return `This means: ${text.substring(0, 100)}... Let me break it down into smaller parts for you.`;
    }

    return `Here's another way to say this: ${text}`;
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading your document...</Text>
      </View>
    );
  }

  if (!document) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title} numberOfLines={2}>
          {document.title}
        </Text>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={isDesktop && styles.scrollContentDesktop} showsVerticalScrollIndicator={false}>
        <View style={styles.successBanner}>
          <CheckCircle size={24} color="#059669" strokeWidth={2} />
          <Text style={styles.successText}>
            Here's the Easier Version
          </Text>
        </View>

        {document.layout_info && (
          <View style={styles.layoutBadges}>
            {document.layout_info.hasHandwriting && (
              <View style={styles.badge}>
                <PenLine size={16} color="#7c3aed" strokeWidth={2} />
                <Text style={styles.badgeText}>Handwriting detected</Text>
              </View>
            )}
            {document.layout_info.hasTables && (
              <View style={styles.badge}>
                <Table size={16} color="#0891b2" strokeWidth={2} />
                <Text style={styles.badgeText}>Contains tables</Text>
              </View>
            )}
            {document.layout_info.hasColumns && (
              <View style={styles.badge}>
                <FileText size={16} color="#ea580c" strokeWidth={2} />
                <Text style={styles.badgeText}>Multi-column layout</Text>
              </View>
            )}
          </View>
        )}

        <View style={[styles.section, styles.summarySection]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Simple Summary</Text>
            {Platform.OS !== 'web' && (
              <TouchableOpacity
                style={styles.speakButton}
                onPress={() =>
                  handleSpeak(getSectionText('summary'), 'summary')
                }
                activeOpacity={0.7}>
                {speaking && currentSection === 'summary' ? (
                  <VolumeX size={24} color="#2563eb" strokeWidth={2} />
                ) : (
                  <Volume2 size={24} color="#2563eb" strokeWidth={2} />
                )}
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.helperText}>
            This is the big picture in a few short sentences.
          </Text>
          <TouchableOpacity onPress={() => handleTextPress(document.simplified_summary)} activeOpacity={0.8}>
            <Text style={styles.summaryText}>{document.simplified_summary}</Text>
          </TouchableOpacity>
          <Text style={styles.tapHint}>💡 Tap to explain more</Text>
        </View>

        <View style={[styles.section, styles.pointsSection]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Key Points</Text>
            {Platform.OS !== 'web' && (
              <TouchableOpacity
                style={styles.speakButton}
                onPress={() => handleSpeak(getSectionText('points'), 'points')}
                activeOpacity={0.7}>
                {speaking && currentSection === 'points' ? (
                  <VolumeX size={24} color="#059669" strokeWidth={2} />
                ) : (
                  <Volume2 size={24} color="#059669" strokeWidth={2} />
                )}
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.helperText}>
            These are the main things this document talks about.
          </Text>
          {document.key_points.map((point, index) => (
            <TouchableOpacity key={index} onPress={() => handleTextPress(point)} activeOpacity={0.8}>
              <View style={styles.pointItem}>
                <View style={styles.bulletPoint} />
                <Text style={styles.pointText}>{point}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>

        <View style={[styles.section, styles.actionsSection]}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Important Actions</Text>
            {Platform.OS !== 'web' && (
              <TouchableOpacity
                style={styles.speakButton}
                onPress={() =>
                  handleSpeak(getSectionText('actions'), 'actions')
                }
                activeOpacity={0.7}>
                {speaking && currentSection === 'actions' ? (
                  <VolumeX size={24} color="#dc2626" strokeWidth={2} />
                ) : (
                  <Volume2 size={24} color="#dc2626" strokeWidth={2} />
                )}
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.helperText}>
            These are things you may need to do, with dates and money amounts.
          </Text>
          {document.important_actions.length > 0 ? (
            document.important_actions.map((action, index) => (
              <View key={index} style={styles.actionItem}>
                <Text style={styles.actionText}>{action.action}</Text>
                <Text style={styles.deadlineText}>By: {action.deadline}</Text>
              </View>
            ))
          ) : (
            <Text style={styles.emptyActionsText}>
              This document does not ask you to do anything. You can still save it if you like.
            </Text>
          )}
        </View>

        {document.glossary && document.glossary.length > 0 && (
          <View style={[styles.section, styles.glossarySection]}>
            <View style={styles.sectionHeader}>
              <BookOpen size={28} color="#7c3aed" strokeWidth={2} />
              <Text style={styles.sectionTitle}>Word Dictionary</Text>
            </View>
            <Text style={styles.helperText}>
              Tap any word to see what it means with an example.
            </Text>
            <View style={styles.glossaryGrid}>
              {document.glossary.map((term, index) => (
                <TouchableOpacity
                  key={index}
                  style={styles.glossaryTerm}
                  onPress={() => {
                    setSelectedGlossaryTerm(term);
                    setGlossaryVisible(true);
                  }}
                  activeOpacity={0.7}>
                  <Text style={styles.glossaryTermText}>{term.term}</Text>
                  <BookOpen size={16} color="#7c3aed" strokeWidth={2} />
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.footer}>
          <Text style={styles.footerText}>You're doing great! Keep it up!</Text>
        </View>
      </ScrollView>

      <GlossaryBottomSheet
        visible={glossaryVisible}
        term={selectedGlossaryTerm}
        onClose={() => {
          setGlossaryVisible(false);
          setSelectedGlossaryTerm(null);
        }}
      />

      <Modal
        visible={explainModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setExplainModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Let's Make This Even Clearer</Text>
              <TouchableOpacity
                onPress={() => setExplainModalVisible(false)}
                style={styles.closeButton}>
                <X size={28} color="#6b7280" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.originalText}>{selectedText}</Text>

              <View style={styles.divider} />

              <Text style={styles.explanationLabel}>Simpler Explanation:</Text>
              <Text style={styles.explanationText}>
                {getSimplifiedExplanation(selectedText)}
              </Text>

              {Platform.OS !== 'web' && (
                <TouchableOpacity
                  style={styles.readAloudButton}
                  onPress={() => {
                    Speech.speak(getSimplifiedExplanation(selectedText));
                  }}>
                  <Volume2 size={24} color="#2563eb" strokeWidth={2} />
                  <Text style={styles.readAloudText}>Read This Aloud</Text>
                </TouchableOpacity>
              )}
            </ScrollView>

            <TouchableOpacity
              style={styles.gotItButton}
              onPress={() => setExplainModalVisible(false)}>
              <Text style={styles.gotItButtonText}>Got It</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {speaking && Platform.OS !== 'web' && (
        <View style={styles.ttsControlBar}>
          <TouchableOpacity
            style={styles.ttsControlButton}
            onPress={handlePauseResume}
            activeOpacity={0.7}>
            {isPaused ? (
              <Volume2 size={28} color="#ffffff" strokeWidth={2} />
            ) : (
              <VolumeX size={28} color="#ffffff" strokeWidth={2} />
            )}
            <Text style={styles.ttsControlText}>
              {isPaused ? 'Resume' : 'Pause'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.ttsControlButton, styles.stopButton]}
            onPress={handleStopSpeaking}
            activeOpacity={0.7}>
            <X size={28} color="#ffffff" strokeWidth={2} />
            <Text style={styles.ttsControlText}>Stop</Text>
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.bottomBar}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => router.push('/(tabs)')}
          activeOpacity={0.8}>
          <Home size={24} color="#2563eb" strokeWidth={2} />
          <Text style={styles.actionButtonText}>Home</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f9fafb',
    gap: 16,
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 20,
    backgroundColor: '#ffffff',
  },
  backButton: {
    fontSize: 18,
    color: '#2563eb',
    marginBottom: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    lineHeight: 36,
  },
  loadingText: {
    fontSize: 18,
    color: '#6b7280',
  },
  scrollView: {
    flex: 1,
  },
  scrollContentDesktop: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  successBanner: {
    backgroundColor: '#d1fae5',
    margin: 24,
    marginBottom: 16,
    padding: 20,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  successText: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#065f46',
    lineHeight: 27,
  },
  layoutBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginHorizontal: 24,
    marginBottom: 16,
    gap: 8,
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
  },
  section: {
    marginHorizontal: 24,
    marginBottom: 20,
    padding: 24,
    borderRadius: 16,
    backgroundColor: '#ffffff',
    width: '100%',
    maxWidth: 900,
    alignSelf: 'center',
  },
  summarySection: {
    backgroundColor: '#dbeafe',
    borderLeftWidth: 6,
    borderLeftColor: '#2563eb',
  },
  pointsSection: {
    backgroundColor: '#d1fae5',
    borderLeftWidth: 6,
    borderLeftColor: '#059669',
  },
  actionsSection: {
    backgroundColor: '#fee2e2',
    borderLeftWidth: 6,
    borderLeftColor: '#dc2626',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
  },
  speakButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
  },
  helperText: {
    fontSize: 16,
    color: '#6b7280',
    lineHeight: 24,
    marginBottom: 12,
    fontStyle: 'italic',
  },
  summaryText: {
    fontSize: 18,
    color: '#1e3a8a',
    lineHeight: 27,
    fontWeight: '500',
  },
  emptyActionsText: {
    fontSize: 18,
    color: '#991b1b',
    lineHeight: 27,
    fontStyle: 'italic',
  },
  tapHint: {
    fontSize: 14,
    color: '#9ca3af',
    marginTop: 8,
    fontStyle: 'italic',
  },
  pointItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 12,
  },
  bulletPoint: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#059669',
    marginTop: 8,
  },
  pointText: {
    flex: 1,
    fontSize: 18,
    color: '#065f46',
    lineHeight: 27,
  },
  actionItem: {
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  actionText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#991b1b',
    marginBottom: 8,
    lineHeight: 27,
  },
  deadlineText: {
    fontSize: 16,
    color: '#dc2626',
    fontWeight: '500',
  },
  footer: {
    paddingHorizontal: 24,
    paddingVertical: 32,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 18,
    color: '#6b7280',
    textAlign: 'center',
  },
  bottomBar: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 16,
    paddingBottom: 32,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 5,
    alignItems: 'center',
  },
  actionButton: {
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    minHeight: 60,
    width: '100%',
    maxWidth: 480,
  },
  actionButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#2563eb',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  modalBody: {
    padding: 24,
  },
  originalText: {
    fontSize: 18,
    color: '#374151',
    lineHeight: 27,
    marginBottom: 16,
  },
  divider: {
    height: 1,
    backgroundColor: '#e5e7eb',
    marginVertical: 16,
  },
  explanationLabel: {
    fontSize: 16,
    fontWeight: '700',
    color: '#2563eb',
    marginBottom: 12,
  },
  explanationText: {
    fontSize: 18,
    color: '#111827',
    lineHeight: 27,
  },
  readAloudButton: {
    marginTop: 20,
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  readAloudText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2563eb',
  },
  gotItButton: {
    marginHorizontal: 24,
    marginTop: 16,
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  gotItButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  ttsControlBar: {
    position: 'absolute',
    bottom: 90,
    left: 24,
    right: 24,
    backgroundColor: '#2563eb',
    borderRadius: 16,
    flexDirection: 'row',
    padding: 16,
    gap: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  ttsControlButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 12,
    padding: 12,
    gap: 8,
  },
  stopButton: {
    backgroundColor: '#dc2626',
  },
  ttsControlText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  glossarySection: {
    backgroundColor: '#faf5ff',
    borderLeftWidth: 6,
    borderLeftColor: '#7c3aed',
  },
  glossaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 8,
  },
  glossaryTerm: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 2,
    borderColor: '#e9d5ff',
  },
  glossaryTermText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#7c3aed',
  },
});
