CREATE TABLE app_mapping (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  scenario_id VARCHAR(50) NOT NULL,
  steps_json TEXT NOT NULL,
  status VARCHAR(20) NOT NULL,
  source VARCHAR(20) NOT NULL,
  created_at TIMESTAMP NOT NULL,
  approved_at TIMESTAMP
);

CREATE TABLE guide_event (
  id BIGSERIAL PRIMARY KEY,
  session_id UUID NOT NULL,
  run_id UUID NOT NULL,
  scenario_id VARCHAR(50) NOT NULL,
  app_id VARCHAR(50) NOT NULL,
  mode VARCHAR(10) NOT NULL,
  type VARCHAR(30) NOT NULL,
  intent_key VARCHAR(50),
  answer VARCHAR(10),
  client_ts TIMESTAMP NOT NULL,
  received_at TIMESTAMP NOT NULL
);

CREATE INDEX idx_event_scenario ON guide_event (scenario_id, app_id, run_id);
