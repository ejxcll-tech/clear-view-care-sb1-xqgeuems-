import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!
);

export type TextSize = 'small' | 'medium' | 'large';
export type Contrast = 'standard' | 'high';

interface PreferencesContextType {
  textSize: TextSize;
  contrast: Contrast;
  language: string;
  setTextSize: (size: TextSize) => void;
  setContrast: (contrast: Contrast) => void;
  setLanguage: (language: string) => void;
  loadPreferences: () => Promise<void>;
  isLoading: boolean;
}

const PreferencesContext = createContext<PreferencesContextType | undefined>(undefined);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [textSize, setTextSizeState] = useState<TextSize>('medium');
  const [contrast, setContrastState] = useState<Contrast>('standard');
  const [language, setLanguageState] = useState<string>('en');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadPreferences();
  }, []);

  const loadPreferences = async () => {
    try {
      setIsLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setIsLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('user_profiles')
        .select('preferred_text_size, preferred_contrast, preferred_language')
        .eq('id', user.id)
        .maybeSingle();

      if (profile) {
        setTextSizeState(profile.preferred_text_size as TextSize);
        setContrastState(profile.preferred_contrast as Contrast);
        setLanguageState(profile.preferred_language);
      }
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const setTextSize = async (size: TextSize) => {
    setTextSizeState(size);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('user_profiles')
          .update({ preferred_text_size: size })
          .eq('id', user.id);
      }
    } catch (error) {
      console.error('Error saving text size:', error);
    }
  };

  const setContrast = async (contrastValue: Contrast) => {
    setContrastState(contrastValue);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('user_profiles')
          .update({ preferred_contrast: contrastValue })
          .eq('id', user.id);
      }
    } catch (error) {
      console.error('Error saving contrast:', error);
    }
  };

  const setLanguage = async (lang: string) => {
    setLanguageState(lang);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase
          .from('user_profiles')
          .update({ preferred_language: lang })
          .eq('id', user.id);
      }
    } catch (error) {
      console.error('Error saving language:', error);
    }
  };

  return (
    <PreferencesContext.Provider
      value={{
        textSize,
        contrast,
        language,
        setTextSize,
        setContrast,
        setLanguage,
        loadPreferences,
        isLoading,
      }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  const context = useContext(PreferencesContext);
  if (context === undefined) {
    throw new Error('usePreferences must be used within a PreferencesProvider');
  }
  return context;
}
