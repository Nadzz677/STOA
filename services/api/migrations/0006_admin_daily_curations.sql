-- STOA Admin CMS: Daily Curations Schedule & Publishing Workflow

CREATE TABLE IF NOT EXISTS daily_curations (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
    day_number INT UNSIGNED NOT NULL,
    publish_date DATE NOT NULL UNIQUE,
    virtue VARCHAR(32) NOT NULL DEFAULT 'TEMPERANCE',
    virtue_greek VARCHAR(64) NOT NULL DEFAULT 'Sophrosyne',
    philosopher_id BIGINT UNSIGNED NOT NULL,
    work_id BIGINT UNSIGNED NULL,
    source_citation VARCHAR(160) NOT NULL,
    axiom_text TEXT NOT NULL,
    discourse_title VARCHAR(200) NOT NULL,
    discourse_body MEDIUMTEXT NOT NULL,
    estimated_read_minutes SMALLINT UNSIGNED NOT NULL DEFAULT 3,
    status VARCHAR(24) NOT NULL DEFAULT 'DRAFT',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_curations_philosopher FOREIGN KEY (philosopher_id) REFERENCES philosophers(id) ON DELETE CASCADE,
    CONSTRAINT fk_curations_work FOREIGN KEY (work_id) REFERENCES works(id) ON DELETE SET NULL,
    CONSTRAINT chk_curations_virtue CHECK (virtue IN ('WISDOM', 'COURAGE', 'JUSTICE', 'TEMPERANCE')),
    CONSTRAINT chk_curations_status CHECK (status IN ('PUBLISHED', 'SCHEDULED', 'DRAFT')),
    INDEX idx_curations_status_date (status, publish_date DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO daily_curations (
    id, day_number, publish_date, virtue, virtue_greek,
    philosopher_id, work_id, source_citation, axiom_text,
    discourse_title, discourse_body, estimated_read_minutes, status
) VALUES
(
    1, 42, CURRENT_DATE(), 'TEMPERANCE', 'Sophrosyne',
    1, 1, 'Meditations, Book IV',
    'You have power over your mind — not outside events. Realize this, and you will find strength.',
    'Morning Meditation: The Obstacle Is The Way',
    'The mind adapts and converts to its own purposes the obstacle to our acting. What stood in the way becomes the path forward; what impeded the work now serves as the forge for endurance and unshakeable character.\n\nPractice seeing friction not as an interruption to your day, but as the raw marble out of which temperance, justice, and fortitude are carved. Nothing external has jurisdiction over your moral choice unless you grant it entry.',
    3, 'PUBLISHED'
),
(
    2, 43, DATE_ADD(CURRENT_DATE(), INTERVAL 1 DAY), 'WISDOM', 'Phronesis',
    2, 2, 'Letters from a Stoic, XIII',
    'We suffer more often in imagination than in reality.',
    'On Groundless Fears & Mental Rehearsal',
    'There are more things likely to frighten us than there are to crush us. What I advise you to do is not to be unhappy before the crisis comes; since it may be that the dangers before which you paled will never come upon you.',
    3, 'SCHEDULED'
),
(
    3, 44, DATE_ADD(CURRENT_DATE(), INTERVAL 2 DAY), 'COURAGE', 'Andreia',
    3, 3, 'Enchiridion, LI',
    'How long are you going to wait before you demand the best for yourself?',
    'End the Delay of Moral Excellence',
    'You are no longer a youth, but a full-grown person. If you remain negligent and indolent, making delay after delay and fixing one day after another after which you will attend to yourself, you will unwittingly remain an ordinary person all your life.',
    2, 'SCHEDULED'
),
(
    4, 45, DATE_ADD(CURRENT_DATE(), INTERVAL 3 DAY), 'JUSTICE', 'Dikaiosyne',
    1, 1, 'Meditations, Book VI',
    'What is not good for the beehive is not good for the bee.',
    'Cosmopolitan Duty & Common Good',
    'We were born to work together like feet, hands, and eyes, like the two rows of teeth, upper and lower. To obstruct one another is contrary to nature. Measure every action by how it serves the whole human commonwealth.',
    3, 'SCHEDULED'
),
(
    5, 46, DATE_ADD(CURRENT_DATE(), INTERVAL 4 DAY), 'TEMPERANCE', 'Sophrosyne',
    4, 5, 'Stoic Fragments, VII',
    'Man conquers the world by conquering himself.',
    'Quiet Mastery in Small Steps',
    'Well-being is realized by small steps, but is truly no small thing. Restraint in speech, appetite, and anger builds an unassailable inner porch.',
    2, 'DRAFT'
),
(
    6, 47, DATE_ADD(CURRENT_DATE(), INTERVAL 5 DAY), 'WISDOM', 'Phronesis',
    5, 7, 'Lectures, Discourse III',
    'If you accomplish something good with hard work, the labor passes quickly, but the good endures.',
    'Enduring Good Over Fleeting Ease',
    'If you do something shameful in pursuit of pleasure, the pleasure vanishes in a moment, while the shame remains. Choose the effort whose fruit outlives the hour.',
    2, 'DRAFT'
);
