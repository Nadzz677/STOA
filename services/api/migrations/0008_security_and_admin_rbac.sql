-- STOA Phase 5: Security Hardening, Admin RBAC & Performance Indexes

ALTER TABLE users
    ADD COLUMN role VARCHAR(16) NOT NULL DEFAULT 'USER' AFTER password_hash,
    ADD CONSTRAINT chk_users_role CHECK (role IN ('USER', 'ADMIN'));

ALTER TABLE user_sessions
    MODIFY COLUMN expires_at DATETIME NOT NULL;

CREATE INDEX idx_progress_user_updated ON user_reading_progress (user_id, updated_at DESC);
CREATE INDEX idx_quotes_daily_axiom ON quotes (is_daily_axiom, id);
CREATE INDEX idx_passages_daily_discourse ON passages (is_daily_discourse, id);

UPDATE anthologies
SET subtitle_meta = '6 curated passages • Seneca & Marcus Aurelius'
WHERE id = 1;

UPDATE anthologies
SET subtitle_meta = '6 curated passages • Dawn preparation rituals'
WHERE id = 2;
