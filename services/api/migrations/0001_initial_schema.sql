-- STOA Initial Relational Schema (MySQL 8.0)
-- Charset: utf8mb4 for classical Greek terms (Ataraxia, Sophrosyne, Stoa Poikile)

CREATE TABLE IF NOT EXISTS philosophers (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    short_name VARCHAR(64) NOT NULL,
    role_epithet VARCHAR(100) NOT NULL,
    era VARCHAR(32) NOT NULL,
    era_label VARCHAR(64) NOT NULL,
    origin_city VARCHAR(100) NULL,
    lifespan VARCHAR(64) NOT NULL,
    sort_year SMALLINT NOT NULL,
    bio TEXT NOT NULL,
    core_focus TEXT NOT NULL,
    spotlight_quote TEXT NULL,
    spotlight_quote_ref VARCHAR(100) NULL,
    masterpiece_label VARCHAR(64) NULL,
    masterpiece_title VARCHAR(160) NULL,
    masterpiece_meta VARCHAR(64) NULL,
    avatar_url VARCHAR(512) NULL,
    books_display_count INT UNSIGNED NOT NULL DEFAULT 0,
    passages_display_count INT UNSIGNED NOT NULL DEFAULT 0,
    quotes_display_count INT UNSIGNED NOT NULL DEFAULT 0,
    is_spotlight BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_philosophers_era CHECK (era IN ('EARLY_STOA', 'MIDDLE_STOA', 'LATE_ROMAN')),
    INDEX idx_philosophers_era_sort (era, sort_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS works (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    philosopher_id BIGINT UNSIGNED NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(180) NOT NULL,
    work_type_badge VARCHAR(48) NOT NULL,
    synopsis TEXT NOT NULL,
    category VARCHAR(64) NOT NULL,
    cover_theme VARCHAR(48) NOT NULL DEFAULT 'marble',
    total_passages INT UNSIGNED NOT NULL DEFAULT 0,
    is_canonical BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_works_philosopher FOREIGN KEY (philosopher_id) REFERENCES philosophers(id) ON DELETE CASCADE,
    INDEX idx_works_category (category),
    INDEX idx_works_philosopher (philosopher_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS passages (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    work_id BIGINT UNSIGNED NOT NULL,
    section_ref VARCHAR(120) NOT NULL,
    title VARCHAR(200) NOT NULL,
    excerpt TEXT NOT NULL,
    body_text MEDIUMTEXT NOT NULL,
    estimated_read_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 3,
    audio_url VARCHAR(512) NULL,
    audio_duration_seconds INT UNSIGNED NULL,
    category VARCHAR(64) NOT NULL DEFAULT 'MINDFULNESS',
    sequence_order INT UNSIGNED NOT NULL DEFAULT 1,
    is_daily_discourse BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_passages_work FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE,
    INDEX idx_passages_work_seq (work_id, sequence_order),
    INDEX idx_passages_category (category),
    FULLTEXT KEY ft_passages_search (title, excerpt, body_text)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quotes (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    philosopher_id BIGINT UNSIGNED NOT NULL,
    work_id BIGINT UNSIGNED NULL,
    passage_id BIGINT UNSIGNED NULL,
    citation VARCHAR(120) NOT NULL,
    source_subtitle VARCHAR(120) NULL,
    body TEXT NOT NULL,
    virtue VARCHAR(32) NOT NULL DEFAULT 'WISDOM',
    virtue_greek VARCHAR(64) NOT NULL DEFAULT 'Phronesis',
    audio_duration_seconds INT UNSIGNED NULL,
    favorites_count INT UNSIGNED NOT NULL DEFAULT 0,
    is_editors_axiom BOOLEAN NOT NULL DEFAULT FALSE,
    is_daily_axiom BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_quotes_philosopher FOREIGN KEY (philosopher_id) REFERENCES philosophers(id) ON DELETE CASCADE,
    CONSTRAINT fk_quotes_work FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE SET NULL,
    CONSTRAINT fk_quotes_passage FOREIGN KEY (passage_id) REFERENCES passages(id) ON DELETE SET NULL,
    CONSTRAINT chk_quotes_virtue CHECK (virtue IN ('WISDOM', 'COURAGE', 'JUSTICE', 'TEMPERANCE')),
    INDEX idx_quotes_philosopher (philosopher_id),
    INDEX idx_quotes_favorites (favorites_count DESC),
    FULLTEXT KEY ft_quotes_search (body, citation)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS tags (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(64) NOT NULL UNIQUE,
    name VARCHAR(64) NOT NULL,
    category VARCHAR(32) NOT NULL DEFAULT 'THEME',
    CONSTRAINT chk_tags_category CHECK (category IN ('VIRTUE', 'THEME', 'DISCIPLINE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quote_tags (
    quote_id BIGINT UNSIGNED NOT NULL,
    tag_id BIGINT UNSIGNED NOT NULL,
    PRIMARY KEY (quote_id, tag_id),
    CONSTRAINT fk_quote_tags_quote FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE,
    CONSTRAINT fk_quote_tags_tag FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS anthologies (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    slug VARCHAR(100) NOT NULL UNIQUE,
    title VARCHAR(160) NOT NULL,
    subtitle_meta VARCHAR(180) NOT NULL,
    description TEXT NULL,
    icon_key VARCHAR(48) NOT NULL DEFAULT 'scroll',
    curated_count SMALLINT UNSIGNED NOT NULL DEFAULT 4,
    sort_order SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS anthology_passages (
    anthology_id BIGINT UNSIGNED NOT NULL,
    passage_id BIGINT UNSIGNED NOT NULL,
    step_order SMALLINT UNSIGNED NOT NULL DEFAULT 1,
    PRIMARY KEY (anthology_id, passage_id),
    CONSTRAINT fk_anthology_passages_anthology FOREIGN KEY (anthology_id) REFERENCES anthologies(id) ON DELETE CASCADE,
    CONSTRAINT fk_anthology_passages_passage FOREIGN KEY (passage_id) REFERENCES passages(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(64) NOT NULL UNIQUE,
    display_name VARCHAR(120) NOT NULL,
    avatar_url VARCHAR(512) NULL,
    stoic_state_badge VARCHAR(64) NOT NULL DEFAULT 'Ataraxia',
    current_streak_days INT UNSIGNED NOT NULL DEFAULT 1,
    longest_streak_days INT UNSIGNED NOT NULL DEFAULT 1,
    last_active_date DATE NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_reading_progress (
    user_id BIGINT UNSIGNED NOT NULL,
    work_id BIGINT UNSIGNED NOT NULL,
    current_passage_id BIGINT UNSIGNED NOT NULL,
    progress_percent TINYINT UNSIGNED NOT NULL DEFAULT 0,
    minutes_remaining SMALLINT UNSIGNED NOT NULL DEFAULT 5,
    status VARCHAR(32) NOT NULL DEFAULT 'IN_PROGRESS',
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, work_id),
    CONSTRAINT fk_progress_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_progress_work FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE CASCADE,
    CONSTRAINT fk_progress_passage FOREIGN KEY (current_passage_id) REFERENCES passages(id) ON DELETE CASCADE,
    CONSTRAINT chk_progress_pct CHECK (progress_percent <= 100),
    CONSTRAINT chk_progress_status CHECK (status IN ('IN_PROGRESS', 'COMPLETED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS user_favorite_quotes (
    user_id BIGINT UNSIGNED NOT NULL,
    quote_id BIGINT UNSIGNED NOT NULL,
    is_bookmarked BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (user_id, quote_id),
    CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_fav_quote FOREIGN KEY (quote_id) REFERENCES quotes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS journal_entries (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    user_id BIGINT UNSIGNED NOT NULL,
    entry_date DATE NOT NULL,
    routine_type VARCHAR(24) NOT NULL DEFAULT 'EVENING',
    prompt_text VARCHAR(255) NOT NULL DEFAULT 'What was truly within your control today?',
    controlled_reactions BOOLEAN NOT NULL DEFAULT FALSE,
    controlled_intentions BOOLEAN NOT NULL DEFAULT FALSE,
    controlled_efforts BOOLEAN NOT NULL DEFAULT FALSE,
    reactions_note TEXT NULL,
    intentions_note TEXT NULL,
    efforts_note TEXT NULL,
    general_reflection TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_journal_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT chk_journal_routine CHECK (routine_type IN ('MORNING', 'EVENING')),
    UNIQUE KEY uq_user_date_routine (user_id, entry_date, routine_type),
    KEY idx_journal_user_date (user_id, entry_date DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
