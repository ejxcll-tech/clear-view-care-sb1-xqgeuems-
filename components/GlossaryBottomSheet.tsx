import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { X, BookOpen } from 'lucide-react-native';

interface GlossaryTerm {
  term: string;
  definition: string;
  example: string;
}

interface GlossaryBottomSheetProps {
  visible: boolean;
  term: GlossaryTerm | null;
  onClose: () => void;
}

export default function GlossaryBottomSheet({ visible, term, onClose }: GlossaryBottomSheetProps) {
  if (!term) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}>
        <TouchableOpacity
          style={styles.bottomSheet}
          activeOpacity={1}
          onPress={(e) => e.stopPropagation()}>
          <View style={styles.handle} />

          <View style={styles.header}>
            <View style={styles.headerContent}>
              <BookOpen size={24} color="#2563eb" strokeWidth={2} />
              <Text style={styles.headerTitle}>Word Meaning</Text>
            </View>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={onClose}
              activeOpacity={0.7}>
              <X size={24} color="#6b7280" strokeWidth={2} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.termContainer}>
              <Text style={styles.termTitle}>{term.term}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>What it means:</Text>
              <Text style={styles.definition}>{term.definition}</Text>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionLabel}>Example:</Text>
              <View style={styles.exampleBox}>
                <Text style={styles.example}>{term.example}</Text>
              </View>
            </View>
          </ScrollView>
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  bottomSheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
    paddingBottom: 32,
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: '#d1d5db',
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 12,
    marginBottom: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    padding: 24,
  },
  termContainer: {
    marginBottom: 24,
  },
  termTitle: {
    fontSize: 32,
    fontWeight: '700',
    color: '#2563eb',
    lineHeight: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6b7280',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  definition: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
    lineHeight: 30,
  },
  exampleBox: {
    backgroundColor: '#f9fafb',
    borderLeftWidth: 4,
    borderLeftColor: '#2563eb',
    borderRadius: 8,
    padding: 16,
  },
  example: {
    fontSize: 18,
    color: '#374151',
    lineHeight: 27,
    fontStyle: 'italic',
  },
});
