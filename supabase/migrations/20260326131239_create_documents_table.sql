/*
  # Create documents table for simplified document storage

  1. New Tables
    - `documents`
      - `id` (uuid, primary key) - Unique identifier for each document
      - `user_id` (uuid, nullable) - For future authentication integration
      - `title` (text) - Document title or filename
      - `original_text` (text) - Original extracted text from document
      - `simplified_summary` (text) - Plain language summary
      - `key_points` (jsonb) - Array of 5-8 key points
      - `important_actions` (jsonb) - Array of important actions with deadlines
      - `document_type` (text) - Type: 'pdf', 'image', or 'text'
      - `created_at` (timestamptz) - When document was created
      - `updated_at` (timestamptz) - When document was last updated

  2. Security
    - Enable RLS on `documents` table
    - Add policy for public access (temporary, will be replaced with auth policies)
    
  3. Important Notes
    - Initially allowing public access for MVP
    - Will be updated with proper authentication policies in production
*/

CREATE TABLE IF NOT EXISTS documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  title text NOT NULL DEFAULT 'Untitled Document',
  original_text text NOT NULL,
  simplified_summary text,
  key_points jsonb DEFAULT '[]'::jsonb,
  important_actions jsonb DEFAULT '[]'::jsonb,
  document_type text NOT NULL CHECK (document_type IN ('pdf', 'image', 'text')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to documents"
  ON documents
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert access to documents"
  ON documents
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update access to documents"
  ON documents
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete access to documents"
  ON documents
  FOR DELETE
  TO public
  USING (true);