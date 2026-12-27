CREATE TABLE nav_mapping (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  source VARCHAR(10) NOT NULL,
  status VARCHAR(10) NOT NULL,
  routes_json TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL,
  approved_at TIMESTAMP,
  approved_by VARCHAR(50)
);
CREATE INDEX nav_mapping_app_status ON nav_mapping (app_id, status);
