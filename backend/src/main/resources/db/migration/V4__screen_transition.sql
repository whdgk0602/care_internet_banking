ALTER TABLE app_screen ADD COLUMN popup BOOLEAN NOT NULL DEFAULT FALSE;
CREATE TABLE screen_transition (
  id BIGSERIAL PRIMARY KEY,
  app_id VARCHAR(50) NOT NULL,
  from_seq INT NOT NULL,
  element_ref VARCHAR(60) NOT NULL,
  to_seq INT NOT NULL,
  UNIQUE (app_id, from_seq, element_ref, to_seq)
);
