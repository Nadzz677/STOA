-- STOA Canonical Seed Data matching UI Design Blueprint

INSERT IGNORE INTO users (id, username, display_name, avatar_url, stoic_state_badge, current_streak_days, longest_streak_days, last_active_date)
VALUES (1, 'marcus_reader', 'Aurelian Practitioner', NULL, 'Ataraxia', 42, 42, CURRENT_DATE());

INSERT IGNORE INTO philosophers (
    id, slug, name, short_name, role_epithet, era, era_label, origin_city, lifespan, sort_year,
    bio, core_focus, spotlight_quote, spotlight_quote_ref,
    masterpiece_label, masterpiece_title, masterpiece_meta,
    books_display_count, passages_display_count, quotes_display_count, is_spotlight
) VALUES
(
    1, 'marcus-aurelius', 'Marcus Aurelius', 'Marcus Aurelius', 'The Philosopher Emperor',
    'LATE_ROMAN', 'Late Roman Stoa', 'Rome', '121 - 180 AD', 121,
    'Roman Emperor and private diarist whose personal notebooks became the supreme testament to Stoic self-governance under immense imperial pressure.',
    'Duty, radical humility in supreme power, civic service, and strict self-governance.',
    'Waste no more time arguing about what a good man should be. Be one.', 'Book X.16',
    'MASTERPIECE', 'Meditations', '12 Books',
    12, 140, 380, TRUE
),
(
    2, 'seneca', 'Seneca the Younger', 'Seneca', 'STATESMAN',
    'LATE_ROMAN', 'LATE ROMAN', 'Corduba', '4 BC - 65 AD', -4,
    'Roman statesman, dramatist, and essayist who distilled Stoic ethics into luminous letters on friendship, mortality, anger, and the art of time.',
    'Key focus on wealth detachment, facing adversity with tranquil poise, and the deliberate art of leisure (otium).',
    'We suffer more often in imagination than in reality.', 'Letters to Lucilius XIII.4',
    'MASTERPIECE', 'Letters to Lucilius', '124 Letters',
    10, 124, 214, FALSE
),
(
    3, 'epictetus', 'Epictetus', 'Epictetus', 'FREED SAGE',
    'LATE_ROMAN', 'LATE ROMAN', 'Hierapolis', '50 - 135 AD', 50,
    'Born enslaved in Phrygia and later freed in Rome, Epictetus founded a renowned philosophical school in Nicopolis centered on unshakable moral freedom.',
    'Pioneered the dichotomy of control: distinguishing what is strictly up to us versus external fate. Champion of moral invulnerability and radical acceptance.',
    'Don''t explain your philosophy. Embody it.', 'Enchiridion XLVI',
    'MASTERPIECE', 'Discourses & Enchiridion', '4 Books',
    4, 96, 186, FALSE
),
(
    4, 'zeno-of-citium', 'Zeno of Citium', 'Zeno', 'THE FOUNDER',
    'EARLY_STOA', 'EARLY ATHENS', 'Citium (Cyprus)', '334 - 262 BC', -334,
    'Shipwrecked purple-dye merchant turned Athenian sage. Gathered disciples under the columned shade of the Stoa Poikile (Painted Porch).',
    'Shipwrecked purple-dye merchant turned Athenian sage. Gathered disciples under the columned shade of the Stoa Poikile (Painted Porch).',
    'Well-being is realized by small steps, but is truly no small thing.', 'Diogenes Laertius VII',
    'PILLAR DOCTRINE', 'Living in Accord with Nature', 'Fragments',
    1, 24, 72, FALSE
),
(
    5, 'musonius-rufus', 'Musonius Rufus', 'Musonius Rufus', 'ROMAN SOCRATES',
    'MIDDLE_STOA', 'MIDDLE / PRE-LATE', 'Volsinii (Etruria)', '30 - 100 AD', 30,
    'Teacher to Epictetus. Advocated equal philosophical education for women, frugal nourishment, physical endurance, and relentless everyday ethics over abstract theorizing.',
    'Teacher to Epictetus. Advocated equal philosophical education for women, frugal nourishment, physical endurance, and relentless everyday ethics over abstract theorizing.',
    'If you accomplish something good with hard work, the labor passes quickly, but the good endures.', 'Lectures & Sayings',
    'MAJOR RECORD', 'Lectures & Sayings (Cora)', '21 Discourses',
    1, 21, 64, FALSE
),
(
    6, 'cleanthes', 'Cleanthes of Assos', 'Cleanthes', 'THE BOXER & POET',
    'EARLY_STOA', 'EARLY ATHENS', 'Assos (Troad)', '331 - 232 BC', -331,
    'Pugilist who hauled well-water by night to fund his daylight studies under Zeno. Immortalized for his unwavering physical grit and devotion to cosmic order.',
    'Pugilist who hauled well-water by night to fund his daylight studies under Zeno. Immortalized for his unwavering physical grit and devotion to cosmic order.',
    'Fate leads the willing, and drags along the reluctant.', 'Hymn to Zeus',
    'SUBLIME ODE', 'Hymn to Zeus', 'Poetic Stanza',
    1, 12, 42, FALSE
);

INSERT IGNORE INTO works (id, philosopher_id, slug, title, work_type_badge, synopsis, category, cover_theme, total_passages, is_canonical) VALUES
(1, 1, 'meditations', 'Meditations', '12 BOOKS', 'Practical leadership, inward sovereign retreat, and daily reminders written on campaign.', 'RESILIENCE', 'marble-bust', 12, TRUE),
(2, 2, 'letters-from-a-stoic', 'Letters from a Stoic', '124 EPISTLES', 'Intimate advice on friendship, the fear of death, and mastering inner anxiety.', 'MEMENTO MORI', 'wax-scroll', 124, TRUE),
(3, 3, 'enchiridion', 'Enchiridion', 'HANDBOOK', 'Direct lectures on moral discipline, freedom, and the dichotomy of control.', 'CONTROL', 'temple-columns', 53, TRUE),
(4, 2, 'on-shortness-of-life', 'On Shortness of Life', 'ESSAY', 'Urgent reflections on intentional living and reclaiming hours lost to distraction.', 'MEMENTO MORI', 'hourglass', 20, TRUE),
(5, 4, 'zeno-fragments', 'Stoic Fragments', 'FRAGMENTS', 'Foundational maxims recorded by Diogenes Laertius from the Painted Porch in Athens.', 'EQUANIMITY', 'stoa-porch', 12, FALSE),
(6, 6, 'hymn-to-zeus', 'Hymn to Zeus', 'POETIC ODE', 'Devotional Stoic verse celebrating Logos and harmony with cosmic reason.', 'DUTY', 'laurel', 6, FALSE);

INSERT IGNORE INTO passages (id, work_id, section_ref, title, excerpt, body_text, estimated_read_minutes, audio_duration_seconds, category, sequence_order, is_daily_discourse) VALUES
(
    1, 1, 'Book II: On the River Gran Among the Quadi',
    'Book II: On the River Gran Among the Quadi',
    '“When you wake up in the morning, tell yourself: The people I deal with today will be meddling, ungrateful, arrogant, dishonest, jealous, and surly.”',
    'When you wake up in the morning, tell yourself: The people I deal with today will be meddling, ungrateful, arrogant, dishonest, jealous, and surly. They are like this because they can''t distinguish good from evil. But I have seen the beauty of good, and the ugliness of evil, and have recognized that the wrongdoer has a nature related to my own — not of the same blood or birth, but the same mind, and possessing a share of the divine.\n\nNone of them can hurt me. No one can implicate me in ugliness. Nor can I feel angry at my relative, or hate him. We were born to work together like feet, hands, and eyes, like the two rows of teeth, upper and lower. To obstruct each other is unnatural. To feel anger at someone, to turn your back on him: these are obstructions.',
    5, 180, 'RESILIENCE', 1, FALSE
),
(
    2, 1, 'Book V.20 — Daily Discourse',
    'Morning Meditation: The Obstacle Is The Way',
    'The mind adapts and converts to its own purposes the obstacle to our acting. What stood in the way becomes the path forward;',
    'Our actions may be impeded by them, but there can be no impeding our intentions or our dispositions. Because we can accommodate and adapt. The mind adapts and converts to its own purposes the obstacle to our acting.\n\nThe impediment to action advances action. What stands in the way becomes the way.\n\nPractice seeing friction not as an interruption to your day, but as the raw marble out of which temperance, justice, and fortitude are carved. Nothing external has jurisdiction over your moral choice unless you grant it entry.',
    3, 180, 'CONTROL', 2, TRUE
),
(
    3, 2, 'Epistulae Morales XIII.4',
    'Letter XIII: On Groundless Fears',
    'There are more things likely to frighten us than there are to crush us; we suffer more often in imagination than in reality.',
    'There are more things, Lucilius, likely to frighten us than there are to crush us; we suffer more often in imagination than in reality. I am not speaking to you in the Stoic strain but in my milder style. For it is our Stoic fashion to speak of all those things, which provoke cries and groans, as unimportant and beneath notice; but you and I must drop such great-sounding words, although, Heaven knows, they are true enough.\n\nWhat I advise you to do is, not to be unhappy before the crisis comes; since it may be that the dangers before which you paled as if they were threatening you, will never come upon you; they certainly have not yet come.',
    4, 210, 'EQUANIMITY', 1, FALSE
),
(
    4, 3, 'Enchiridion I',
    'On What Is Up to Us',
    'Some things are in our control and others not. Things in our control are opinion, pursuit, desire, aversion, and whatever are our own actions.',
    'Some things are in our control and others not. Things in our control are opinion, pursuit, desire, aversion, and, in a word, whatever are our own actions. Things not in our control are body, property, reputation, command, and, in one word, whatever are not our own actions.\n\nRemember, therefore, that if you suppose that things which are slavish by nature are also free, and that what belongs to others is your own, then you will be hindered. You will lament, you will be disturbed, and you will find fault both with gods and men.',
    4, 150, 'CONTROL', 1, FALSE
),
(
    5, 4, 'De Brevitate Vitae I',
    'Life Is Long If You Know How to Use It',
    'It is not that we have a short time to live, but that we waste a lot of it. Life is long enough, and a sufficiently generous amount has been given to us.',
    'It is not that we have a short time to live, but that we waste a lot of it. Life is long enough, and a sufficiently generous amount has been given to us for the highest achievements if it were all well invested.\n\nBut when it is wasted in heedless luxury and spent on no good activity, we are forced at last by death''s final constraint to realize that it has passed away before we knew it was passing. So it is: we are not given a short life but we make it short, and we are not ill-supplied but wasteful of it.',
    5, 240, 'MEMENTO MORI', 1, FALSE
),
(
    6, 5, 'Diogenes Laertius VII.87',
    'Living in Agreement with Nature',
    'Zeno first defined the goal as living in agreement with nature, which is to live according to virtue.',
    'Zeno was the first to designate the end as living in agreement with nature, which is to live according to virtue; for nature leads us to virtue. Every living impulse aligns with cosmic reason when stripped of excessive passion and false opinion.',
    2, 90, 'DUTY', 1, FALSE
),
(
    7, 6, 'Stobaeus Eclogae I.1.12',
    'Lead Me, O Zeus, and Thou O Destiny',
    'Lead me, O Zeus, and thou O Destiny, whithersoever I am by you appointed to go; for I will follow without hesitation.',
    'Lead me, O Zeus, and thou O Destiny,\nWhithersoever I am by you appointed to go;\nFor I will follow without hesitation;\nAnd even if I choose not, through cowardice or folly,\nStill shall I follow.',
    2, 95, 'MINDFULNESS', 1, FALSE
);

INSERT IGNORE INTO quotes (
    id, philosopher_id, work_id, passage_id, citation, source_subtitle, body,
    virtue, virtue_greek, audio_duration_seconds, favorites_count, is_editors_axiom, is_daily_axiom
) VALUES
(
    1, 1, 1, 2, 'Meditations, Book IV', 'Meditations IV',
    'You have power over your mind — not outside events. Realize this, and you will find strength.',
    'TEMPERANCE', 'Sophrosyne', 120, 1450, FALSE, TRUE
),
(
    2, 1, 1, 1, 'MEDITATIONS IV.3', 'Meditations',
    'The soul becomes dyed with the color of its thoughts.',
    'WISDOM', 'Phronesis', NULL, 1200, FALSE, FALSE
),
(
    3, 2, 2, 3, 'LETTERS TO LUCILIUS XIII.4', 'Epistulae Morales',
    'We suffer more often in imagination than in reality.',
    'COURAGE', 'Andreia', NULL, 1080, TRUE, FALSE
),
(
    4, 3, 3, 4, 'ENCHIRIDION XLVI', 'THE DISCOURSES',
    'Don''t explain your philosophy. Embody it.',
    'JUSTICE', 'Dikaiosyne', NULL, 890, FALSE, FALSE
),
(
    5, 4, 5, 6, 'STOA FOUNDER • FRAGMENTS', 'Diogenes Laertius VII',
    'Well-being is realized by small steps, but is truly no small thing.',
    'TEMPERANCE', 'Sophrosyne', NULL, 640, FALSE, FALSE
),
(
    6, 5, NULL, NULL, 'LECTURES & SAYINGS VIII', 'Cora Fragments',
    'To learn what is good and practice it daily is the whole art of living.',
    'WISDOM', 'Phronesis', NULL, 420, FALSE, FALSE
),
(
    7, 6, 6, 7, 'HYMN TO ZEUS', 'Poetic Stanza',
    'Fate leads the willing, and drags along the reluctant.',
    'COURAGE', 'Andreia', NULL, 510, FALSE, FALSE
);

INSERT IGNORE INTO tags (id, slug, name, category) VALUES
(1, 'mindset', 'Mindset', 'THEME'),
(2, 'self-awareness', 'SelfAwareness', 'DISCIPLINE'),
(3, 'anxiety', 'Anxiety', 'THEME'),
(4, 'perception', 'Perception', 'DISCIPLINE'),
(5, 'action', 'Action', 'DISCIPLINE'),
(6, 'character', 'Character', 'VIRTUE'),
(7, 'virtue', 'Virtue', 'VIRTUE'),
(8, 'habits', 'Habits', 'THEME');

INSERT IGNORE INTO quote_tags (quote_id, tag_id) VALUES
(1, 1), (1, 4),
(2, 1), (2, 2),
(3, 3), (3, 4),
(4, 5), (4, 6),
(5, 7), (5, 8),
(6, 5), (6, 7),
(7, 1), (7, 7);

INSERT IGNORE INTO anthologies (id, slug, title, subtitle_meta, description, icon_key, curated_count, sort_order) VALUES
(1, 'facing-grief-and-loss', 'Facing Grief & Loss', '5 curated passages • Seneca & Marcus Aurelius', 'Consolations and impermanence reflections for seasons of bereavement and transition.', 'heart-hand', 5, 1),
(2, 'mastering-the-morning-mindset', 'Mastering the Morning Mindset', '4 curated passages • Dawn preparation rituals', 'Praemeditatio malorum and morning orientation before entering the public square.', 'sun', 4, 2),
(3, 'navigating-anger-and-conflict', 'Navigating Anger & Conflict', '6 curated passages • From ''De Ira'' and Discourses', 'Cooling the spark of provocation and reclaiming composure during interpersonal friction.', 'scale', 6, 3);

INSERT IGNORE INTO anthology_passages (anthology_id, passage_id, step_order) VALUES
(1, 5, 1),
(1, 3, 2),
(2, 1, 1),
(2, 2, 2),
(2, 4, 3),
(3, 1, 1),
(3, 4, 2);

INSERT IGNORE INTO user_reading_progress (user_id, work_id, current_passage_id, progress_percent, minutes_remaining, status)
VALUES (1, 1, 1, 68, 5, 'IN_PROGRESS');

INSERT IGNORE INTO user_favorite_quotes (user_id, quote_id, is_bookmarked) VALUES
(1, 2, TRUE),
(1, 3, TRUE);

INSERT IGNORE INTO journal_entries (
    id, user_id, entry_date, routine_type, prompt_text,
    controlled_reactions, controlled_intentions, controlled_efforts,
    reactions_note, intentions_note, efforts_note, general_reflection
) VALUES (
    1, 1, CURRENT_DATE(), 'EVENING', 'What was truly within your control today?',
    TRUE, TRUE, TRUE,
    'Paused before responding to an urgent schedule change.',
    'Kept focus on steady clarity rather than approval.',
    'Completed morning reading and deep work without complaint.',
    'Practiced temperance in small exchanges throughout the afternoon.'
);
