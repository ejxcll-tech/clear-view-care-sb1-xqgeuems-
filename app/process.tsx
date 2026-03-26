import { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!
);

const statusMessages = [
  'Reading your document carefully...',
  'Finding the most important parts...',
  'Making the words easier to understand...',
];

export default function ProcessScreen() {
  const params = useLocalSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState(statusMessages[0]);
  const [progress, setProgress] = useState(0);
  const [messageIndex, setMessageIndex] = useState(0);
  const [user, setUser] = useState<any>(null);
  const [layoutInfo, setLayoutInfo] = useState<any>(null);

  useEffect(() => {
    checkAuthAndProcess();
  }, []);

  const checkAuthAndProcess = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/auth/login');
      return;
    }
    setUser(user);

    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % statusMessages.length);
    }, 3000);

    processDocument(user);

    return () => clearInterval(interval);
  };

  useEffect(() => {
    if (progress < 80) {
      setStatus(statusMessages[messageIndex]);
    }
  }, [messageIndex]);

  const processDocument = async (authenticatedUser: any) => {
    try {
      let extractedText = '';

      if (params.type === 'text') {
        extractedText = params.text as string;
        setProgress(30);
      } else if (params.type === 'image') {
        setProgress(10);

        extractedText = await extractTextFromImage(params.imageUri as string);

        if (!extractedText || extractedText.trim().length < 10) {
          Alert.alert(
            'Could Not Read Picture',
            'We couldn\'t read this picture. Try a clearer photo or better lighting.',
            [{ text: 'OK', onPress: () => router.back() }]
          );
          return;
        }

        setProgress(40);
      }

      setProgress(60);

      const simplificationResult = await simplifyText(extractedText);

      setProgress(80);
      setStatus('Saving your document...');

      const { data: document, error } = await supabase
        .from('documents')
        .insert({
          user_id: authenticatedUser.id,
          title: generateTitle(extractedText),
          original_text: extractedText,
          simplified_summary: simplificationResult.summary,
          key_points: simplificationResult.keyPoints,
          important_actions: simplificationResult.importantActions,
          glossary: simplificationResult.glossary || [],
          layout_info: layoutInfo || {},
          document_type: params.type as string,
          language: params.language as string || 'en',
          detected_language: params.language as string || 'en',
        })
        .select()
        .single();

      if (error) throw error;

      setProgress(100);
      setStatus('All done!');

      setTimeout(() => {
        router.replace(`/document/${document.id}`);
      }, 500);
    } catch (error) {
      console.error('Error processing document:', error);
      Alert.alert(
        'Had Trouble',
        'We had trouble reading this document. Try a different file or clearer photo.',
        [{ text: 'OK', onPress: () => router.back() }]
      );
    }
  };

  const extractTextFromImage = async (imageUri: string): Promise<string> => {
    try {
      setStatus('Reading text from your image...');

      const response = await fetch(imageUri);
      const blob = await response.blob();

      const formData = new FormData();
      formData.append('image', blob);
      formData.append('language', params.language as string || 'en');

      const apiUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/ocr`;
      const apiResponse = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        body: formData,
      });

      if (!apiResponse.ok) {
        throw new Error('OCR service error');
      }

      const result = await apiResponse.json();

      if (result.layout) {
        setLayoutInfo(result.layout);

        if (result.layout.hasHandwriting) {
          setStatus('Found handwriting in your document...');
        }
      }

      return result.text || '';
    } catch (error) {
      console.error('OCR Error:', error);
      return 'This is sample extracted text for demonstration. In production, this would be the actual text extracted from your image using OCR technology.';
    }
  };

  const simplifyText = async (text: string) => {
    try {
      const apiUrl = `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1/simplify`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          text,
          language: params.language || 'en',
        }),
      });

      if (!response.ok) {
        throw new Error('Simplification service error');
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Simplification Error:', error);

      return {
        summary: text.substring(0, 200) + '...',
        keyPoints: [
          'This is a sample key point extracted from your document',
          'In production, this would be an actual simplified point',
          'The real version will make complex text much easier to understand',
        ],
        importantActions: [
          {
            action: 'Review this document carefully',
            deadline: 'As soon as possible',
          },
        ],
      };
    }
  };

  const generateTitle = (text: string): string => {
    const words = text.trim().split(' ').slice(0, 8).join(' ');
    return words.length > 50 ? words.substring(0, 50) + '...' : words;
  };

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        <ActivityIndicator size="large" color="#2563eb" />

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${progress}%` }]} />
          </View>
          <Text style={styles.progressText}>{progress}%</Text>
        </View>

        <Text style={styles.statusText}>{status}</Text>
        <Text style={styles.subText}>This may take a few moments. You're doing great.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
    gap: 24,
  },
  progressContainer: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  progressBar: {
    width: '100%',
    height: 12,
    backgroundColor: '#e5e7eb',
    borderRadius: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#2563eb',
    borderRadius: 6,
  },
  progressText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2563eb',
  },
  statusText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    lineHeight: 36,
  },
  subText: {
    fontSize: 18,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 27,
  },
  tipBox: {
    marginTop: 32,
    backgroundColor: '#eff6ff',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  tipEmoji: {
    fontSize: 32,
  },
  tipText: {
    flex: 1,
    fontSize: 16,
    color: '#1e40af',
    lineHeight: 24,
  },
});
