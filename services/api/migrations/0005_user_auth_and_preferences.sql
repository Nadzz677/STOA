-- STOA Phase 3 Track 2: User Authentication, Sessions & Daily Routine Preferences

ALTER TABLE users
    ADD COLUMN email VARCHAR(190) NULL AFTER username,
    ADD COLUMN password_hash VARCHAR(255) NULL AFTER email,
    ADD COLUMN morning_reminder_time VARCHAR(5) NOT NULL DEFAULT '07:00' AFTER avatar_url,
    ADD COLUMN evening_reminder_time VARCHAR(5) NOT NULL DEFAULT '21:00' AFTER morning_reminder_time,
    ADD COLUMN preferred_virtue VARCHAR(32) NOT NULL DEFAULT 'TEMPERANCE' AFTER evening_reminder_time,
    ADD CONSTRAINT chk_users_preferred_virtue CHECK (
        preferred_virtue IN ('WISDOM', 'COURAGE', 'JUSTICE', 'TEMPERANCE')
    );

CREATE UNIQUE INDEX uq_users_email ON users (email);

UPDATE users
SET email = 'marcus@stoa.app'
WHERE id = 1 AND email IS NULL;

CREATE TABLE IF NOT EXISTS user_sessions (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    device_label VARCHAR(120) NULL,
    expires_at TIMESTAMP NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    INDEX idx_sessions_user (user_id),
    INDEX idx_sessions_expires (expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
