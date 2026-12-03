-- STOA Phase 2: Expand Canonical Works & Thematic Anthologies with Multi-Passage Sequences

INSERT IGNORE INTO passages (
    id, work_id, section_ref, title, excerpt, body_text,
    estimated_read_minutes, audio_duration_seconds, category, sequence_order, is_daily_discourse
) VALUES
(
    8, 1, 'Book IV.3 — The Inner Citadel',
    'Retreat Into Your Own Mind',
    'Men seek retreats for themselves, houses in the country, sea-shores, and mountains; but nowhere can a man find a quieter or more untroubled retreat than in his own soul.',
    'Men seek retreats for themselves, houses in the country, sea-shores, and mountains; and you too are wont to desire such things very much. But this is altogether a mark of the most common sort of men, for it is in your power whenever you shall choose to retire into yourself.\n\nFor nowhere either with more quiet or more freedom from trouble does a man retire than into his own soul, particularly when he has within him such thoughts that by looking into them he is immediately in perfect tranquility.\n\nConstantly then give to yourself this retreat, and renew yourself; and let your principles be brief and fundamental, which, as soon as you shall recur to them, will be sufficient to cleanse the soul completely, and to send you back free from all discontent with the things to which you return.',
    4, 165, 'MINDFULNESS', 3, FALSE
),
(
    9, 2, 'Epistulae Morales XVI.1',
    'Letter XVI: On Philosophy, the Guide of Life',
    'Philosophy is no trick to catch the public; it is not devised for show. It is a matter, not of words, but of facts.',
    'It is clear to you, I am sure, Lucilius, that no man can live a happy life, or even a supportable life, without the study of wisdom; you know also that a happy life is reached when our wisdom is brought to completion, but that life is at least endurable even when our wisdom is only begun.\n\nPhilosophy is no trick to catch the public; it is not devised for show. It is a matter, not of words, but of facts. It molds and constructs the soul; it orders our life, guides our conduct, shows us what we should do and what we should leave undone; it sits at the helm and directs our course as we waver amid uncertainties.',
    4, 190, 'DUTY', 2, FALSE
),
(
    10, 2, 'Epistulae Morales XXIV.18',
    'Letter XXIV: On Despising Death',
    'I am not so foolish as to go through at this juncture the arguments which Epicurus harps upon, and say that the terrors of the world below are idle.',
    'What I am advising you to do is not to be afraid of the end. Remember that what you fear is not death itself, which is an instant transition, but the rumor of it that precedes the hour.\n\nWe die every day; for every day a little of our life is taken from us; even when we are growing, our life is on the wane. This very day which we are now spending is shared between ourselves and death. It is not the last drop that empties the water-clock, but all that which previously has flowed out.',
    5, 220, 'MEMENTO MORI', 3, FALSE
),
(
    11, 3, 'Enchiridion V',
    'Things Do Not Disturb Us — Judgments Do',
    'Men are disturbed not by things, but by the views which they take of things.',
    'Men are disturbed not by things, but by the views which they take of things. Thus death is nothing terrible, else it would have appeared so to Socrates. The terror consists in our notion of death, that it is terrible.\n\nWhen, therefore, we are hindered, or disturbed, or grieved, let us never impute it to others, but to ourselves; that is, to our own views. It is the action of an uninstructed person to reproach others for his own misfortunes; of one entering upon instruction, to reproach himself; and of one perfectly instructed, to reproach neither others nor himself.',
    3, 130, 'EQUANIMITY', 2, FALSE
),
(
    12, 3, 'Enchiridion VIII',
    'Wish Things to Happen As They Do',
    'Demand not that events should happen as you wish; but wish them to happen as they do happen, and your life will go well.',
    'Demand not that events should happen as you wish; but wish them to happen as they do happen, and you will go on well.\n\nIllness is an impediment to the body, but not to the moral purpose, unless itself chooses. Lameness is an impediment to the leg, but not to the will. Say this to yourself with regard to everything that happens; for you will find it to be an impediment to something else, but not truly to yourself.',
    3, 125, 'CONTROL', 3, FALSE
),
(
    13, 4, 'De Brevitate Vitae III',
    'Guarding Your Time Like Property',
    'No one is to be found who is willing to distribute his money, yet among how many does each one of us distribute his life!',
    'No one is to be found who is willing to distribute his money, yet among how many does each one of us distribute his life! People are frugal in guarding their personal property; but as soon as it comes to squandering time, they are most wasteful of the one thing in which it is right to be stingy.\n\nSummon back in memory the days you have spent: how much of your time was taken by a creditor, how much by a mistress, how much by a patron, how much by a client, how much by quarrelling with your wife, how much by punishing your slaves. You will see that only a tiny fraction was ever left to yourself.',
    4, 185, 'MEMENTO MORI', 2, FALSE
),
(
    14, 4, 'De Brevitate Vitae IX',
    'Putting Off Living Is the Greatest Waste',
    'Putting things off is the biggest waste of life: it snatches away each day as it comes, and denies us the present by promising the future.',
    'Can anything be sillier than the point of view of certain people—I mean those who boast of their foresight? They keep themselves too busy in order that they may live better; they spend life in making ready to live!\n\nPutting things off is the biggest waste of life: it snatches away each day as it comes, and denies us the present by promising the future. The greatest obstacle to living is expectancy, which hangs upon tomorrow and loses today. The whole future lies in uncertainty: live immediately.',
    4, 195, 'MEMENTO MORI', 3, FALSE
);

INSERT IGNORE INTO anthology_passages (anthology_id, passage_id, step_order) VALUES
(1, 8, 3),
(1, 10, 4),
(2, 8, 4),
(3, 11, 3),
(3, 12, 4);
