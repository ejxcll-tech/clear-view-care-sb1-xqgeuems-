/*
  # Add Glossary and Layout Support

  1. Changes to documents table
    - Add `glossary` column to store interactive glossary terms with definitions and examples
    - Add `layout_info` column to store document layout metadata (tables, handwriting, sections)
    
  2. Structure
    - `glossary`: JSONB array of objects with term, definition, and example fields
    - `layout_info`: JSONB object with hasHandwriting, hasTables, hasColumns, and sections array

  3. Notes
    - Using JSONB for flexible schema
    - Indexes added for better query performance on JSONB fields
*/

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'glossary'
  ) THEN
    ALTER TABLE documents ADD COLUMN glossary JSONB DEFAULT '[]'::jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'documents' AND column_name = 'layout_info'
  ) THEN
    ALTER TABLE documents ADD COLUMN layout_info JSONB DEFAULT '{}'::jsonb;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_documents_glossary ON documents USING gin (glossary);
CREATE INDEX IF NOT EXISTS idx_documents_layout_info ON documents USING gin (layout_info);
