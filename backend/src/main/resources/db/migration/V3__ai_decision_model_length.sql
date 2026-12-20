-- Some OpenRouter model ids are longer than 50 characters (review M1).
ALTER TABLE ai_decision ALTER COLUMN model SET DATA TYPE VARCHAR(100);
