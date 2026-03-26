import { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInput,
  ScrollView,
  Alert,
  Image,
  Modal,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Camera, Upload, FileText, ArrowRight, Globe, Mic, X, Check } from 'lucide-react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!
);

const SUPPORTED_LANGUAGES = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'pt', name: 'Português', flag: '🇵🇹' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
];

export default function UploadScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 768;
  const [mode, setMode] = useState<'select' | 'camera' | 'text'>('select');
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [textInput, setTextInput] = useState('');
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      router.replace('/auth/login');
      return;
    }
    setUser(user);
    setLoading(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#2563eb" />
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const handleCameraPress = async () => {
    if (!cameraPermission) {
      return;
    }

    if (!cameraPermission.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        Alert.alert(
          'Camera Access',
          'We need camera access to take photos of documents',
          [{ text: 'OK' }]
        );
        return;
      }
    }

    setMode('camera');
  };

  const takePicture = async (camera: any) => {
    if (camera) {
      try {
        const photo = await camera.takePictureAsync();
        setImageUri(photo.uri);
        setMode('select');
        router.push({
          pathname: '/process',
          params: { imageUri: photo.uri, type: 'image', language: selectedLanguage },
        });
      } catch (error) {
        console.error('Error taking picture:', error);
        Alert.alert('Error', 'Could not take picture. Please try again.');
      }
    }
  };

  const handleUploadPress = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: false,
        quality: 1,
      });

      if (!result.canceled && result.assets[0]) {
        setImageUri(result.assets[0].uri);
        router.push({
          pathname: '/process',
          params: { imageUri: result.assets[0].uri, type: 'image', language: selectedLanguage },
        });
      }
    } catch (error) {
      console.error('Error picking image:', error);
      Alert.alert('Error', 'Could not select image. Please try again.');
    }
  };

  const handleTextSubmit = () => {
    if (textInput.trim().length < 10) {
      Alert.alert('Too Short', 'Please enter at least 10 characters to simplify.');
      return;
    }

    router.push({
      pathname: '/process',
      params: { text: textInput, type: 'text', language: selectedLanguage },
    });
  };

  const getSelectedLanguageName = () => {
    const lang = SUPPORTED_LANGUAGES.find(l => l.code === selectedLanguage);
    return lang ? `${lang.flag} ${lang.name}` : 'English';
  };

  if (mode === 'camera') {
    let cameraRef: any = null;

    return (
      <View style={styles.cameraContainer}>
        <CameraView
          style={styles.camera}
          facing="back"
          ref={(ref) => { cameraRef = ref; }}>
          <View style={styles.cameraOverlay}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setMode('select')}>
              <Text style={styles.closeButtonText}>Cancel</Text>
            </TouchableOpacity>

            <View style={styles.cameraFrame} />

            <TouchableOpacity
              style={styles.captureButton}
              onPress={() => takePicture(cameraRef)}>
              <View style={styles.captureButtonInner} />
            </TouchableOpacity>
          </View>
        </CameraView>
      </View>
    );
  }

  if (mode === 'text') {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={() => setMode('select')}>
            <Text style={styles.backButton}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.title}>Type or Paste Text</Text>
        </View>

        <ScrollView style={styles.textInputContainer}>
          <TextInput
            style={styles.textInput}
            placeholder="Paste or type the text you want to simplify..."
            placeholderTextColor="#9ca3af"
            multiline
            value={textInput}
            onChangeText={setTextInput}
            autoFocus
            textAlignVertical="top"
          />
        </ScrollView>

        <View style={styles.submitContainer}>
          <TouchableOpacity
            style={[
              styles.submitButton,
              textInput.trim().length < 10 && styles.submitButtonDisabled,
            ]}
            onPress={handleTextSubmit}
            disabled={textInput.trim().length < 10}>
            <Text style={styles.submitButtonText}>Simplify This Text</Text>
            <ArrowRight size={24} color="#ffffff" strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Text style={styles.backButton}>← Back</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Choose Your Document</Text>
        <Text style={styles.subtitle}>You can take a photo, upload a file, or paste text. Pick what feels easiest.</Text>

        <TouchableOpacity
          style={styles.languageSelector}
          onPress={() => setLanguageModalVisible(true)}>
          <Globe size={20} color="#2563eb" strokeWidth={2} />
          <Text style={styles.languageSelectorText}>{getSelectedLanguageName()}</Text>
          <ArrowRight size={20} color="#2563eb" strokeWidth={2} />
        </TouchableOpacity>
      </View>

      <View style={[styles.optionsContainer, isDesktop && styles.optionsContainerDesktop]}>
        <TouchableOpacity
          style={styles.optionButton}
          onPress={handleCameraPress}
          activeOpacity={0.8}>
          <View style={[styles.iconCircle, { backgroundColor: '#dbeafe' }]}>
            <Camera size={36} color="#2563eb" strokeWidth={2} />
          </View>
          <Text style={styles.optionTitle}>Take a Photo</Text>
          <Text style={styles.optionDescription}>
            Use your camera to photograph the document
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.optionButton}
          onPress={handleUploadPress}
          activeOpacity={0.8}>
          <View style={[styles.iconCircle, { backgroundColor: '#dcfce7' }]}>
            <Upload size={36} color="#16a34a" strokeWidth={2} />
          </View>
          <Text style={styles.optionTitle}>Upload a File</Text>
          <Text style={styles.optionDescription}>
            Choose an image or PDF from your device
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.optionButton}
          onPress={() => setMode('text')}
          activeOpacity={0.8}>
          <View style={[styles.iconCircle, { backgroundColor: '#fef3c7' }]}>
            <FileText size={36} color="#d97706" strokeWidth={2} />
          </View>
          <Text style={styles.optionTitle}>Paste Text Instead</Text>
          <Text style={styles.optionDescription}>
            Enter text directly to simplify
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.tipContainer}>
        <Text style={styles.tipText}>
          Try to make the picture bright and clear so we can read it.
        </Text>
      </View>

      <Modal
        visible={languageModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setLanguageModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Language</Text>
              <TouchableOpacity
                onPress={() => setLanguageModalVisible(false)}
                style={styles.closeModalButton}>
                <X size={28} color="#6b7280" strokeWidth={2} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.languageList} showsVerticalScrollIndicator={false}>
              {SUPPORTED_LANGUAGES.map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.languageOption,
                    selectedLanguage === lang.code && styles.languageOptionSelected,
                  ]}
                  onPress={() => {
                    setSelectedLanguage(lang.code);
                    setLanguageModalVisible(false);
                  }}>
                  <Text style={styles.languageFlag}>{lang.flag}</Text>
                  <Text style={styles.languageName}>{lang.name}</Text>
                  {selectedLanguage === lang.code && (
                    <Check size={24} color="#2563eb" strokeWidth={2} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    paddingTop: 60,
    paddingHorizontal: 24,
    paddingBottom: 24,
    backgroundColor: '#ffffff',
    width: '100%',
    maxWidth: 1000,
    alignSelf: 'center',
  },
  backButton: {
    fontSize: 18,
    color: '#2563eb',
    marginBottom: 16,
    fontWeight: '600',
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
  optionsContainer: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
    gap: 16,
    width: '100%',
    maxWidth: 1000,
    alignSelf: 'center',
  },
  optionsContainerDesktop: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  optionButton: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    minHeight: 160,
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    flex: 1,
    minWidth: 280,
    maxWidth: 320,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  optionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
    textAlign: 'center',
  },
  optionDescription: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  tipContainer: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  tipText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
  },
  loadingContainer: {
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
  cameraContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  closeButton: {
    position: 'absolute',
    top: 60,
    left: 24,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
  },
  closeButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '600',
  },
  cameraFrame: {
    position: 'absolute',
    top: '20%',
    left: '10%',
    right: '10%',
    height: '50%',
    borderWidth: 3,
    borderColor: '#ffffff',
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  captureButton: {
    position: 'absolute',
    bottom: 40,
    alignSelf: 'center',
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonInner: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#2563eb',
  },
  textInputContainer: {
    flex: 1,
    padding: 24,
  },
  textInput: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    fontSize: 18,
    color: '#111827',
    minHeight: 300,
    lineHeight: 27,
  },
  submitContainer: {
    padding: 24,
  },
  submitButton: {
    backgroundColor: '#2563eb',
    borderRadius: 12,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    minHeight: 60,
  },
  submitButtonDisabled: {
    backgroundColor: '#d1d5db',
  },
  submitButtonText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  languageSelector: {
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#eff6ff',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  languageSelectorText: {
    flex: 1,
    fontSize: 16,
    fontWeight: '600',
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
    maxHeight: '70%',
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
  closeModalButton: {
    padding: 4,
  },
  languageList: {
    padding: 16,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#f9fafb',
    marginBottom: 12,
    gap: 12,
  },
  languageOptionSelected: {
    backgroundColor: '#eff6ff',
    borderWidth: 2,
    borderColor: '#2563eb',
  },
  languageFlag: {
    fontSize: 28,
  },
  languageName: {
    flex: 1,
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
});
