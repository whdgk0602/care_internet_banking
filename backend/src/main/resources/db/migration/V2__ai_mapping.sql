CREATE TABLE app_screen (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  seq INT NOT NULL,
  screen_hash CHAR(64) NOT NULL,
  title VARCHAR(40) NOT NULL,
  elements_json TEXT NOT NULL,
  captured_at TIMESTAMP NOT NULL,
  UNIQUE (app_id, seq)
);
CREATE TABLE ai_decision (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  scenario_id VARCHAR(50) NOT NULL,
  screen_hash CHAR(64) NOT NULL,
  model VARCHAR(50) NOT NULL,
  prompt_version VARCHAR(20) NOT NULL,
  input_summary TEXT NOT NULL,
  output_json TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL,
  mapping_id BIGINT
);
CREATE INDEX idx_ai_decision_cache ON ai_decision (screen_hash, scenario_id, prompt_version, model);
ALTER TABLE app_mapping ADD COLUMN approved_by VARCHAR(50);
