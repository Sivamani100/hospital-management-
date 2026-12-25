-- Migration 0013: Structured diagnostic lab report results & scan metadata
-- Allows lab_reports to store auto-extracted diagnosis slip parameters & clinical summary
-- while keeping optional file_path/file_name/mime_type for uploaded/scanned images or PDFs.

ALTER TABLE public.lab_reports
  ALTER COLUMN file_path DROP NOT NULL,
  ALTER COLUMN file_name DROP NOT NULL,
  ALTER COLUMN mime_type DROP NOT NULL;

ALTER TABLE public.lab_reports
  ADD COLUMN IF NOT EXISTS structured_results jsonb DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS clinical_summary text DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS extraction_source text DEFAULT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'lab_reports_extraction_source_check'
  ) THEN
    ALTER TABLE public.lab_reports
      ADD CONSTRAINT lab_reports_extraction_source_check
      CHECK (
        extraction_source IS NULL
        OR extraction_source IN ('sarvam_doc_ai', 'ocr_sarvam', 'ocr_local', 'manual')
      );
  END IF;
END $$;

COMMENT ON COLUMN public.lab_reports.structured_results IS
  'Array of structured diagnostic parameters [{parameter, value, unit, reference_range, flag}] extracted from scanned diagnosis slips or entered by lab tech.';
