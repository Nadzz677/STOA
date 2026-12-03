-- STOA Phase 3: Ensure Musonius Rufus has canonical lectures & passages in MySQL

INSERT IGNORE INTO works (
    id, philosopher_id, slug, title, work_type_badge, synopsis,
    category, cover_theme, total_passages, is_canonical
) VALUES (
    7, 5, 'lectures-and-sayings', 'Lectures & Sayings', '21 DISCOURSES',
    'Practical Roman Stoic lectures on moral endurance, frugality, and equal philosophical education.',
    'DUTY', 'temple-columns', 21, FALSE
);

INSERT IGNORE INTO passages (
    id, work_id, section_ref, title, excerpt, body_text,
    estimated_read_minutes, audio_duration_seconds, category, sequence_order, is_daily_discourse
) VALUES
(
    15, 7, 'Lecture VI — On Training',
    'Training Both Soul and Body',
    'How much more fitting it is to train both soul and body together, since the body serves as an instrument for every virtuous action.',
    'If we have a soul that is eager and strong, yet a body that refuses obedience, our resolve stumbles at the threshold of action. Therefore, the person who pursues philosophy must accustom the body to cold, heat, thirst, simple fare, and hard beds.\n\nSuch training does not aim at mere athletic display, but at liberating the soul from pampered dependency. When discomfort loses its power to intimidate us, we become steady and unbribable in our duties.',
    3, NULL, 'RESILIENCE', 1, FALSE
),
(
    16, 7, 'Lecture III — That Women Too Should Study Philosophy',
    'Virtue Belongs Equally to All',
    'Women as well as men have received from the gods the gift of reason, and the same capacity for justice, courage, and self-mastery.',
    'Women have received from the gods the same reason as men, the reason which we employ in our dealings with one another and by which we judge whether each thing is good or bad, noble or shameful.\n\nSince both sexes possess the same senses, the same limbs, and the same natural inclination toward virtue, it is not fitting that one should seek wisdom while the other is withheld from it. Philosophy is nothing other than the art of living honorably, and every rational soul stands in equal need of it.',
    3, NULL, 'DUTY', 2, FALSE
);
