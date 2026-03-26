/*
  # Add language support to documents table

  1. Changes
    - Add `language` column to documents table to store document language
    - Add `detected_language` column to store auto-detected language
    - Set default language to 'en' (English)
  
  2. Important Notes
    - Existing documents will default to English
    - Language codes follow ISO 639-1 standard (e.g., 'en', 'es', 'fr', 'de')
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'language'
  ) THEN
    ALTER TABLE documents ADD COLUMN language text DEFAULT 'en' NOT NULL;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'detected_language'
  ) THEN
    ALTER TABLE documents ADD COLUMN detected_language text;
  END IF;
END $$;