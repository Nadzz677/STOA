import type {
  AnthologyCardDto,
  FiguresResponseDto,
  LibraryResponseDto,
  PassageDetailDto,
  PhilosopherDetailResponseDto,
  PhilosopherProfileDto,
  PractitionerProfileDto,
  QuoteDto,
  QuotesResponseDto,
  TagDto,
  TodayResponseDto,
  UserHeaderDto,
  WorkCardDto,
} from "../types/api";

export const SEED_USER: UserHeaderDto = {
  id: 1,
  displayName: "Aurelian Practitioner",
  stoicStateBadge: "Novice",
  currentStreakDays: 0,
  longestStreakDays: 0,
  avatarUrl: null,
};

export const SEED_TAGS: TagDto[] = [
  { id: 1, slug: "mindset", name: "Mindset", category: "THEME" },
  { id: 2, slug: "self-awareness", name: "SelfAwareness", category: "DISCIPLINE" },
  { id: 3, slug: "anxiety", name: "Anxiety", category: "THEME" },
  { id: 4, slug: "perception", name: "Perception", category: "DISCIPLINE" },
  { id: 5, slug: "action", name: "Action", category: "DISCIPLINE" },
  { id: 6, slug: "character", name: "Character", category: "VIRTUE" },
  { id: 7, slug: "virtue", name: "Virtue", category: "VIRTUE" },
  { id: 8, slug: "habits", name: "Habits", category: "THEME" },
];

export const SEED_PASSAGES: PassageDetailDto[] = [
  {
    id: 1,
    workId: 1,
    workTitle: "Meditations",
    philosopherName: "Marcus Aurelius",
    sectionRef: "Book II: On the River Gran Among the Quadi",
    title: "Book II: On the River Gran Among the Quadi",
    excerpt:
      "“When you wake up in the morning, tell yourself: The people I deal with today will be meddling, ungrateful, arrogant, dishonest, jealous, and surly.”",
    bodyText:
      "When you wake up in the morning, tell yourself: The people I deal with today will be meddling, ungrateful, arrogant, dishonest, jealous, and surly. They are like this because they can't distinguish good from evil. But I have seen the beauty of good, and the ugliness of evil, and have recognized that the wrongdoer has a nature related to my own — not of the same blood or birth, but the same mind, and possessing a share of the divine.\n\nNone of them can hurt me. No one can implicate me in ugliness. Nor can I feel angry at my relative, or hate him. We were born to work together like feet, hands, and eyes, like the two rows of teeth, upper and lower. To obstruct each other is unnatural. To feel anger at someone, to turn your back on him: these are obstructions.",
    estimatedReadMinutes: 5,
    audioDurationSeconds: 180,
    category: "RESILIENCE",
  },
  {
    id: 2,
    workId: 1,
    workTitle: "Meditations",
    philosopherName: "Marcus Aurelius",
    sectionRef: "Book V.20 — Daily Discourse",
    title: "Morning Meditation: The Obstacle Is The Way",
    excerpt:
      "The mind adapts and converts to its own purposes the obstacle to our acting. What stood in the way becomes the path forward;",
    bodyText:
      "Our actions may be impeded by them, but there can be no impeding our intentions or our dispositions. Because we can accommodate and adapt. The mind adapts and converts to its own purposes the obstacle to our acting.\n\nThe impediment to action advances action. What stands in the way becomes the way.\n\nPractice seeing friction not as an interruption to your day, but as the raw marble out of which temperance, justice, and fortitude are carved. Nothing external has jurisdiction over your moral choice unless you grant it entry.",
    estimatedReadMinutes: 3,
    audioDurationSeconds: 180,
    category: "CONTROL",
  },
  {
    id: 3,
    workId: 2,
    workTitle: "Letters from a Stoic",
    philosopherName: "Seneca the Younger",
    sectionRef: "Epistulae Morales XIII.4",
    title: "Letter XIII: On Groundless Fears",
    excerpt:
      "There are more things likely to frighten us than there are to crush us; we suffer more often in imagination than in reality.",
    bodyText:
      "There are more things, Lucilius, likely to frighten us than there are to crush us; we suffer more often in imagination than in reality. I am not speaking to you in the Stoic strain but in my milder style. For it is our Stoic fashion to speak of all those things, which provoke cries and groans, as unimportant and beneath notice; but you and I must drop such great-sounding words, although, Heaven knows, they are true enough.\n\nWhat I advise you to do is, not to be unhappy before the crisis comes; since it may be that the dangers before which you paled as if they were threatening you, will never come upon you; they certainly have not yet come.",
    estimatedReadMinutes: 4,
    audioDurationSeconds: 210,
    category: "EQUANIMITY",
  },
  {
    id: 4,
    workId: 3,
    workTitle: "Enchiridion",
    philosopherName: "Epictetus",
    sectionRef: "Enchiridion I",
    title: "On What Is Up to Us",
    excerpt:
      "Some things are in our control and others not. Things in our control are opinion, pursuit, desire, aversion, and whatever are our own actions.",
    bodyText:
      "Some things are in our control and others not. Things in our control are opinion, pursuit, desire, aversion, and, in a word, whatever are our own actions. Things not in our control are body, property, reputation, command, and, in one word, whatever are not our own actions.\n\nRemember, therefore, that if you suppose that things which are slavish by nature are also free, and that what belongs to others is your own, then you will be hindered. You will lament, you will be disturbed, and you will find fault both with gods and men.",
    estimatedReadMinutes: 4,
    audioDurationSeconds: 150,
    category: "CONTROL",
  },
  {
    id: 5,
    workId: 4,
    workTitle: "On Shortness of Life",
    philosopherName: "Seneca the Younger",
    sectionRef: "De Brevitate Vitae I",
    title: "Life Is Long If You Know How to Use It",
    excerpt:
      "It is not that we have a short time to live, but that we waste a lot of it. Life is long enough, and a sufficiently generous amount has been given to us.",
    bodyText:
      "It is not that we have a short time to live, but that we waste a lot of it. Life is long enough, and a sufficiently generous amount has been given to us for the highest achievements if it were all well invested.\n\nBut when it is wasted in heedless luxury and spent on no good activity, we are forced at last by death's final constraint to realize that it has passed away before we knew it was passing. So it is: we are not given a short life but we make it short, and we are not ill-supplied but wasteful of it.",
    estimatedReadMinutes: 5,
    audioDurationSeconds: 240,
    category: "MEMENTO MORI",
  },
  {
    id: 6,
    workId: 5,
    workTitle: "Stoic Fragments",
    philosopherName: "Zeno of Citium",
    sectionRef: "Diogenes Laertius VII.87",
    title: "Living in Agreement with Nature",
    excerpt:
      "Zeno first defined the goal as living in agreement with nature, which is to live according to virtue.",
    bodyText:
      "Zeno was the first to designate the end as living in agreement with nature, which is to live according to virtue; for nature leads us to virtue. Every living impulse aligns with cosmic reason when stripped of excessive passion and false opinion.",
    estimatedReadMinutes: 2,
    audioDurationSeconds: 90,
    category: "DUTY",
  },
  {
    id: 7,
    workId: 6,
    workTitle: "Hymn to Zeus",
    philosopherName: "Cleanthes of Assos",
    sectionRef: "Stobaeus Eclogae I.1.12",
    title: "Lead Me, O Zeus, and Thou O Destiny",
    excerpt:
      "Lead me, O Zeus, and thou O Destiny, whithersoever I am by you appointed to go; for I will follow without hesitation.",
    bodyText:
      "Lead me, O Zeus, and thou O Destiny,\nWhithersoever I am by you appointed to go;\nFor I will follow without hesitation;\nAnd even if I choose not, through cowardice or folly,\nStill shall I follow.",
    estimatedReadMinutes: 2,
    audioDurationSeconds: 95,
    category: "MINDFULNESS",
  },
  {
    id: 8,
    workId: 1,
    workTitle: "Meditations",
    philosopherName: "Marcus Aurelius",
    sectionRef: "Book IV.3 — The Inner Citadel",
    title: "Retreat Into Your Own Mind",
    excerpt:
      "Men seek retreats for themselves, houses in the country, sea-shores, and mountains; but nowhere can a man find a quieter or more untroubled retreat than in his own soul.",
    bodyText:
      "Men seek retreats for themselves, houses in the country, sea-shores, and mountains; and you too are wont to desire such things very much. But this is altogether a mark of the most common sort of men, for it is in your power whenever you shall choose to retire into yourself.\n\nFor nowhere either with more quiet or more freedom from trouble does a man retire than into his own soul, particularly when he has within him such thoughts that by looking into them he is immediately in perfect tranquility.\n\nConstantly then give to yourself this retreat, and renew yourself; and let your principles be brief and fundamental, which, as soon as you shall recur to them, will be sufficient to cleanse the soul completely, and to send you back free from all discontent with the things to which you return.",
    estimatedReadMinutes: 4,
    audioDurationSeconds: 165,
    category: "MINDFULNESS",
  },
  {
    id: 9,
    workId: 2,
    workTitle: "Letters from a Stoic",
    philosopherName: "Seneca the Younger",
    sectionRef: "Epistulae Morales XVI.1",
    title: "Letter XVI: On Philosophy, the Guide of Life",
    excerpt:
      "Philosophy is no trick to catch the public; it is not devised for show. It is a matter, not of words, but of facts.",
    bodyText:
      "It is clear to you, I am sure, Lucilius, that no man can live a happy life, or even a supportable life, without the study of wisdom; you know also that a happy life is reached when our wisdom is brought to completion, but that life is at least endurable even when our wisdom is only begun.\n\nPhilosophy is no trick to catch the public; it is not devised for show. It is a matter, not of words, but of facts. It molds and constructs the soul; it orders our life, guides our conduct, shows us what we should do and what we should leave undone; it sits at the helm and directs our course as we waver amid uncertainties.",
    estimatedReadMinutes: 4,
    audioDurationSeconds: 190,
    category: "DUTY",
  },
  {
    id: 10,
    workId: 2,
    workTitle: "Letters from a Stoic",
    philosopherName: "Seneca the Younger",
    sectionRef: "Epistulae Morales XXIV.18",
    title: "Letter XXIV: On Despising Death",
    excerpt:
      "I am not so foolish as to go through at this juncture the arguments which Epicurus harps upon, and say that the terrors of the world below are idle.",
    bodyText:
      "What I am advising you to do is not to be afraid of the end. Remember that what you fear is not death itself, which is an instant transition, but the rumor of it that precedes the hour.\n\nWe die every day; for every day a little of our life is taken from us; even when we are growing, our life is on the wane. This very day which we are now spending is shared between ourselves and death. It is not the last drop that empties the water-clock, but all that which previously has flowed out.",
    estimatedReadMinutes: 5,
    audioDurationSeconds: 220,
    category: "MEMENTO MORI",
  },
  {
    id: 11,
    workId: 3,
    workTitle: "Enchiridion",
    philosopherName: "Epictetus",
    sectionRef: "Enchiridion V",
    title: "Things Do Not Disturb Us — Judgments Do",
    excerpt:
      "Men are disturbed not by things, but by the views which they take of things.",
    bodyText:
      "Men are disturbed not by things, but by the views which they take of things. Thus death is nothing terrible, else it would have appeared so to Socrates. The terror consists in our notion of death, that it is terrible.\n\nWhen, therefore, we are hindered, or disturbed, or grieved, let us never impute it to others, but to ourselves; that is, to our own views. It is the action of an uninstructed person to reproach others for his own misfortunes; of one entering upon instruction, to reproach himself; and of one perfectly instructed, to reproach neither others nor himself.",
    estimatedReadMinutes: 3,
    audioDurationSeconds: 130,
    category: "EQUANIMITY",
  },
  {
    id: 12,
    workId: 3,
    workTitle: "Enchiridion",
    philosopherName: "Epictetus",
    sectionRef: "Enchiridion VIII",
    title: "Wish Things to Happen As They Do",
    excerpt:
      "Demand not that events should happen as you wish; but wish them to happen as they do happen, and your life will go well.",
    bodyText:
      "Demand not that events should happen as you wish; but wish them to happen as they do happen, and you will go on well.\n\nIllness is an impediment to the body, but not to the moral purpose, unless itself chooses. Lameness is an impediment to the leg, but not to the will. Say this to yourself with regard to everything that happens; for you will find it to be an impediment to something else, but not truly to yourself.",
    estimatedReadMinutes: 3,
    audioDurationSeconds: 125,
    category: "CONTROL",
  },
  {
    id: 13,
    workId: 4,
    workTitle: "On Shortness of Life",
    philosopherName: "Seneca the Younger",
    sectionRef: "De Brevitate Vitae III",
    title: "Guarding Your Time Like Property",
    excerpt:
      "No one is to be found who is willing to distribute his money, yet among how many does each one of us distribute his life!",
    bodyText:
      "No one is to be found who is willing to distribute his money, yet among how many does each one of us distribute his life! People are frugal in guarding their personal property; but as soon as it comes to squandering time, they are most wasteful of the one thing in which it is right to be stingy.\n\nSummon back in memory the days you have spent: how much of your time was taken by a creditor, how much by a mistress, how much by a patron, how much by a client, how much by quarrelling with your wife, how much by punishing your slaves. You will see that only a tiny fraction was ever left to yourself.",
    estimatedReadMinutes: 4,
    audioDurationSeconds: 185,
    category: "MEMENTO MORI",
  },
  {
    id: 14,
    workId: 4,
    workTitle: "On Shortness of Life",
    philosopherName: "Seneca the Younger",
    sectionRef: "De Brevitate Vitae IX",
    title: "Putting Off Living Is the Greatest Waste",
    excerpt:
      "Putting things off is the biggest waste of life: it snatches away each day as it comes, and denies us the present by promising the future.",
    bodyText:
      "Can anything be sillier than the point of view of certain people—I mean those who boast of their foresight? They keep themselves too busy in order that they may live better; they spend life in making ready to live!\n\nPutting things off is the biggest waste of life: it snatches away each day as it comes, and denies us the present by promising the future. The greatest obstacle to living is expectancy, which hangs upon tomorrow and loses today. The whole future lies in uncertainty: live immediately.",
    estimatedReadMinutes: 4,
    audioDurationSeconds: 195,
    category: "MEMENTO MORI",
  },
  {
    id: 15,
    workId: 7,
    workTitle: "Lectures & Sayings",
    philosopherName: "Musonius Rufus",
    sectionRef: "Lecture VI — On Training",
    title: "Training Both Soul and Body",
    excerpt:
      "How much more fitting it is to train both soul and body together, since the body serves as an instrument for every virtuous action.",
    bodyText:
      "If we have a soul that is eager and strong, yet a body that refuses obedience, our resolve stumbles at the threshold of action. Therefore, the person who pursues philosophy must accustom the body to cold, heat, thirst, simple fare, and hard beds.\n\nSuch training does not aim at mere athletic display, but at liberating the soul from pampered dependency. When discomfort loses its power to intimidate us, we become steady and unbribable in our duties.",
    estimatedReadMinutes: 3,
    audioDurationSeconds: null,
    category: "RESILIENCE",
  },
  {
    id: 16,
    workId: 7,
    workTitle: "Lectures & Sayings",
    philosopherName: "Musonius Rufus",
    sectionRef: "Lecture III — That Women Too Should Study Philosophy",
    title: "Virtue Belongs Equally to All",
    excerpt:
      "Women as well as men have received from the gods the gift of reason, and the same capacity for justice, courage, and self-mastery.",
    bodyText:
      "Women have received from the gods the same reason as men, the reason which we employ in our dealings with one another and by which we judge whether each thing is good or bad, noble or shameful.\n\nSince both sexes possess the same senses, the same limbs, and the same natural inclination toward virtue, it is not fitting that one should seek wisdom while the other is withheld from it. Philosophy is nothing other than the art of living honorably, and every rational soul stands in equal need of it.",
    estimatedReadMinutes: 3,
    audioDurationSeconds: null,
    category: "DUTY",
  },
];

export const SEED_QUOTES: QuoteDto[] = [
  {
    id: 1,
    philosopherId: 1,
    philosopherSlug: "marcus-aurelius",
    philosopherName: "Marcus Aurelius",
    philosopherShortName: "Marcus Aurelius",
    citation: "Meditations, Book IV",
    sourceSubtitle: "Meditations IV",
    body: "You have power over your mind — not outside events. Realize this, and you will find strength.",
    virtue: "TEMPERANCE",
    virtueGreek: "Sophrosyne",
    audioDurationSeconds: 120,
    favoritesCount: 1450,
    isEditorsAxiom: false,
    isBookmarked: false,
    tags: [SEED_TAGS[0], SEED_TAGS[3]],
  },
  {
    id: 2,
    philosopherId: 1,
    philosopherSlug: "marcus-aurelius",
    philosopherName: "Marcus Aurelius",
    philosopherShortName: "Marcus Aurelius",
    citation: "MEDITATIONS IV.3",
    sourceSubtitle: "Meditations",
    body: "The soul becomes dyed with the color of its thoughts.",
    virtue: "WISDOM",
    virtueGreek: "Phronesis",
    audioDurationSeconds: null,
    favoritesCount: 1200,
    isEditorsAxiom: false,
    isBookmarked: true,
    tags: [SEED_TAGS[0], SEED_TAGS[1]],
  },
  {
    id: 3,
    philosopherId: 2,
    philosopherSlug: "seneca",
    philosopherName: "Seneca",
    philosopherShortName: "Seneca",
    citation: "LETTERS TO LUCILIUS XIII.4",
    sourceSubtitle: "Epistulae Morales",
    body: "We suffer more often in imagination than in reality.",
    virtue: "COURAGE",
    virtueGreek: "Andreia",
    audioDurationSeconds: null,
    favoritesCount: 1080,
    isEditorsAxiom: true,
    isBookmarked: true,
    tags: [SEED_TAGS[2], SEED_TAGS[3]],
  },
  {
    id: 4,
    philosopherId: 3,
    philosopherSlug: "epictetus",
    philosopherName: "Epictetus",
    philosopherShortName: "Epictetus",
    citation: "ENCHIRIDION XLVI",
    sourceSubtitle: "THE DISCOURSES",
    body: "Don't explain your philosophy. Embody it.",
    virtue: "JUSTICE",
    virtueGreek: "Dikaiosyne",
    audioDurationSeconds: null,
    favoritesCount: 890,
    isEditorsAxiom: false,
    isBookmarked: false,
    tags: [SEED_TAGS[4], SEED_TAGS[5]],
  },
  {
    id: 5,
    philosopherId: 4,
    philosopherSlug: "zeno-of-citium",
    philosopherName: "Zeno of Citium",
    philosopherShortName: "Zeno",
    citation: "STOA FOUNDER • FRAGMENTS",
    sourceSubtitle: "Diogenes Laertius VII",
    body: "Well-being is realized by small steps, but is truly no small thing.",
    virtue: "TEMPERANCE",
    virtueGreek: "Sophrosyne",
    audioDurationSeconds: null,
    favoritesCount: 640,
    isEditorsAxiom: false,
    isBookmarked: false,
    tags: [SEED_TAGS[6], SEED_TAGS[7]],
  },
  {
    id: 6,
    philosopherId: 5,
    philosopherSlug: "musonius-rufus",
    philosopherName: "Musonius Rufus",
    philosopherShortName: "Musonius Rufus",
    citation: "LECTURES & SAYINGS VIII",
    sourceSubtitle: "Cora Fragments",
    body: "To learn what is good and practice it daily is the whole art of living.",
    virtue: "WISDOM",
    virtueGreek: "Phronesis",
    audioDurationSeconds: null,
    favoritesCount: 420,
    isEditorsAxiom: false,
    isBookmarked: false,
    tags: [SEED_TAGS[4], SEED_TAGS[6]],
  },
  {
    id: 7,
    philosopherId: 6,
    philosopherSlug: "cleanthes",
    philosopherName: "Cleanthes of Assos",
    philosopherShortName: "Cleanthes",
    citation: "HYMN TO ZEUS",
    sourceSubtitle: "Poetic Stanza",
    body: "Fate leads the willing, and drags along the reluctant.",
    virtue: "COURAGE",
    virtueGreek: "Andreia",
    audioDurationSeconds: null,
    favoritesCount: 510,
    isEditorsAxiom: false,
    isBookmarked: false,
    tags: [SEED_TAGS[0], SEED_TAGS[6]],
  },
];

export const SEED_WORKS: WorkCardDto[] = [
  {
    id: 1,
    slug: "meditations",
    title: "Meditations",
    philosopherId: 1,
    philosopherName: "MARCUS AURELIUS",
    workTypeBadge: "12 BOOKS",
    synopsis: "Practical leadership, inward sovereign retreat, and daily reminders.",
    category: "RESILIENCE",
    coverTheme: "marble-bust",
    totalPassages: 12,
    isCanonical: true,
  },
  {
    id: 2,
    slug: "letters-from-a-stoic",
    title: "Letters from a Stoic",
    philosopherId: 2,
    philosopherName: "LUCIUS SENECA",
    workTypeBadge: "124 EPISTLES",
    synopsis: "Intimate advice on friendship, the fear of death, and tranquility.",
    category: "MEMENTO MORI",
    coverTheme: "wax-scroll",
    totalPassages: 124,
    isCanonical: true,
  },
  {
    id: 3,
    slug: "enchiridion",
    title: "Enchiridion",
    philosopherId: 3,
    philosopherName: "EPICTETUS",
    workTypeBadge: "HANDBOOK",
    synopsis: "Direct lectures on moral discipline, freedom, and inner choice.",
    category: "CONTROL",
    coverTheme: "temple-columns",
    totalPassages: 53,
    isCanonical: true,
  },
  {
    id: 4,
    slug: "on-shortness-of-life",
    title: "On Shortness of Life",
    philosopherId: 2,
    philosopherName: "LUCIUS SENECA",
    workTypeBadge: "ESSAY",
    synopsis: "Urgent reflections on intentional living and reclaiming lost hours.",
    category: "MEMENTO MORI",
    coverTheme: "hourglass",
    totalPassages: 20,
    isCanonical: true,
  },
];

export const SEED_ANTHOLOGIES: AnthologyCardDto[] = [
  {
    id: 1,
    slug: "facing-grief-and-loss",
    title: "Facing Grief & Loss",
    subtitleMeta: "5 curated passages • Seneca & Marcus Aurelius",
    description: "Consolations and impermanence reflections for seasons of bereavement and transition.",
    iconKey: "heart-hand",
    curatedCount: 5,
  },
  {
    id: 2,
    slug: "mastering-the-morning-mindset",
    title: "Mastering the Morning Mindset",
    subtitleMeta: "4 curated passages • Dawn preparation rituals",
    description: "Praemeditatio malorum and morning orientation before entering the public square.",
    iconKey: "sun",
    curatedCount: 4,
  },
  {
    id: 3,
    slug: "navigating-anger-and-conflict",
    title: "Navigating Anger & Conflict",
    subtitleMeta: "6 curated passages • From 'De Ira' and Discourses",
    description: "Cooling the spark of provocation and reclaiming composure during friction.",
    iconKey: "scale",
    curatedCount: 6,
  },
];

export const SEED_PHILOSOPHERS: PhilosopherProfileDto[] = [
  {
    id: 1,
    slug: "marcus-aurelius",
    name: "Marcus Aurelius",
    shortName: "Marcus Aurelius",
    roleEpithet: "The Philosopher Emperor",
    era: "LATE_ROMAN",
    eraLabel: "Late Roman Stoa",
    originCity: "Rome",
    lifespan: "121 – 180 AD",
    sortYear: 121,
    bio: "Roman Emperor and private diarist whose notebooks became the supreme testament to Stoic self-governance.",
    coreFocus: "Duty, radical humility in supreme power, civic service, and strict self-governance.",
    spotlightQuote: "Waste no more time arguing about what a good man should be. Be one.",
    spotlightQuoteRef: "Book X.16",
    masterpieceLabel: "MASTERPIECE",
    masterpieceTitle: "Meditations",
    masterpieceMeta: "12 Books",
    avatarUrl: null,
    booksDisplayCount: 12,
    passagesDisplayCount: 140,
    quotesDisplayCount: 380,
    isSpotlight: true,
  },
  {
    id: 2,
    slug: "seneca",
    name: "Seneca the Younger",
    shortName: "Seneca",
    roleEpithet: "STATESMAN",
    era: "LATE_ROMAN",
    eraLabel: "LATE ROMAN",
    originCity: "Corduba",
    lifespan: "4 BC – 65 AD",
    sortYear: -4,
    bio: "Roman statesman, dramatist, and essayist who distilled Stoic ethics into luminous letters.",
    coreFocus: "Key focus on wealth detachment, facing adversity with tranquil poise, and the deliberate art of leisure (otium).",
    spotlightQuote: "We suffer more often in imagination than in reality.",
    spotlightQuoteRef: "Letters to Lucilius XIII.4",
    masterpieceLabel: "MASTERPIECE",
    masterpieceTitle: "Letters to Lucilius",
    masterpieceMeta: "124 Letters",
    avatarUrl: null,
    booksDisplayCount: 10,
    passagesDisplayCount: 124,
    quotesDisplayCount: 214,
    isSpotlight: false,
  },
  {
    id: 3,
    slug: "epictetus",
    name: "Epictetus",
    shortName: "Epictetus",
    roleEpithet: "FREED SAGE",
    era: "LATE_ROMAN",
    eraLabel: "LATE ROMAN",
    originCity: "Hierapolis",
    lifespan: "50 – 135 AD",
    sortYear: 50,
    bio: "Born enslaved in Phrygia and freed in Rome, Epictetus founded a school centered on moral freedom.",
    coreFocus: "Pioneered the dichotomy of control: distinguishing what is strictly up to us versus external fate. Champion of moral invulnerability and radical acceptance.",
    spotlightQuote: "Don't explain your philosophy. Embody it.",
    spotlightQuoteRef: "Enchiridion XLVI",
    masterpieceLabel: "MASTERPIECE",
    masterpieceTitle: "Discourses & Enchiridion",
    masterpieceMeta: "4 Books",
    avatarUrl: null,
    booksDisplayCount: 4,
    passagesDisplayCount: 96,
    quotesDisplayCount: 186,
    isSpotlight: false,
  },
  {
    id: 4,
    slug: "zeno-of-citium",
    name: "Zeno of Citium",
    shortName: "Zeno",
    roleEpithet: "THE FOUNDER",
    era: "EARLY_STOA",
    eraLabel: "EARLY ATHENS",
    originCity: "Citium (Cyprus)",
    lifespan: "334 – 262 BC",
    sortYear: -334,
    bio: "Shipwrecked merchant turned Athenian sage who founded Stoicism at the Painted Porch.",
    coreFocus: "Shipwrecked purple-dye merchant turned Athenian sage. Gathered disciples under the columned shade of the Stoa Poikile (Painted Porch).",
    spotlightQuote: "Well-being is realized by small steps, but is truly no small thing.",
    spotlightQuoteRef: "Diogenes Laertius VII",
    masterpieceLabel: "PILLAR DOCTRINE",
    masterpieceTitle: "Living in Accord with Nature",
    masterpieceMeta: "Fragments",
    avatarUrl: null,
    booksDisplayCount: 1,
    passagesDisplayCount: 24,
    quotesDisplayCount: 72,
    isSpotlight: false,
  },
  {
    id: 5,
    slug: "musonius-rufus",
    name: "Musonius Rufus",
    shortName: "Musonius Rufus",
    roleEpithet: "ROMAN SOCRATES",
    era: "MIDDLE_STOA",
    eraLabel: "MIDDLE / PRE-LATE",
    originCity: "Volsinii (Etruria)",
    lifespan: "30 – 100 AD",
    sortYear: 30,
    bio: "Teacher to Epictetus and champion of practical everyday ethics.",
    coreFocus: "Teacher to Epictetus. Advocated equal philosophical education for women, frugal nourishment, physical endurance, and relentless everyday ethics over abstract theorizing.",
    spotlightQuote: "To learn what is good and practice it daily is the whole art of living.",
    spotlightQuoteRef: "Lectures & Sayings",
    masterpieceLabel: "MAJOR RECORD",
    masterpieceTitle: "Lectures & Sayings (Cora)",
    masterpieceMeta: "21 Discourses",
    avatarUrl: null,
    booksDisplayCount: 1,
    passagesDisplayCount: 21,
    quotesDisplayCount: 64,
    isSpotlight: false,
  },
  {
    id: 6,
    slug: "cleanthes",
    name: "Cleanthes of Assos",
    shortName: "Cleanthes",
    roleEpithet: "THE BOXER & POET",
    era: "EARLY_STOA",
    eraLabel: "EARLY ATHENS",
    originCity: "Assos (Troad)",
    lifespan: "331 – 232 BC",
    sortYear: -331,
    bio: "Successor to Zeno who labored by night to study philosophy by day.",
    coreFocus: "Pugilist who hauled well-water by night to fund his daylight studies under Zeno. Immortalized for his unwavering physical grit and devotion to cosmic order.",
    spotlightQuote: "Fate leads the willing, and drags along the reluctant.",
    spotlightQuoteRef: "Hymn to Zeus",
    masterpieceLabel: "SUBLIME ODE",
    masterpieceTitle: "Hymn to Zeus",
    masterpieceMeta: "Poetic Stanza",
    avatarUrl: null,
    booksDisplayCount: 1,
    passagesDisplayCount: 12,
    quotesDisplayCount: 42,
    isSpotlight: false,
  },
];

export function buildSeedToday(): TodayResponseDto {
  const formattedDate = new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
  })
    .format(new Date())
    .toUpperCase();

  return {
    user: SEED_USER,
    dateLabel: formattedDate,
    routineLabel: "Sunrise Routine",
    dailyVirtue: {
      name: "TEMPERANCE",
      greekTerm: "Sophrosyne",
      description:
        "Self-mastery, deliberate restraint, and clarity of judgment in the face of impulse.",
    },
    axiomOfTheDay: SEED_QUOTES[0],
    dailyDiscourse: SEED_PASSAGES[1],
    eveningExamination: {
      entryDate: new Date().toISOString().slice(0, 10),
      routineType: "EVENING",
      promptText: "What was truly within your control today?",
      controlledReactions: true,
      controlledIntentions: true,
      controlledEfforts: true,
      reactionsNote: null,
      intentionsNote: null,
      effortsNote: null,
      generalReflection: null,
    },
    mementoMori: {
      eyebrow: "MEMENTO MORI",
      message: "Live this day as if it were both your first and your last.",
    },
  };
}

export function buildSeedLibrary(category?: string, q?: string): LibraryResponseDto {
  const normalizedCat = category?.trim().toUpperCase();
  const query = q?.trim().toLowerCase();

  const works = SEED_WORKS.filter((w) => {
    const matchesCat =
      !normalizedCat || normalizedCat === "ALL" || w.category.toUpperCase() === normalizedCat;
    const matchesQuery =
      !query ||
      w.title.toLowerCase().includes(query) ||
      w.synopsis.toLowerCase().includes(query) ||
      w.philosopherName.toLowerCase().includes(query);
    return matchesCat && matchesQuery;
  });

  const anthologies = SEED_ANTHOLOGIES.filter((a) => {
    if (!query) return true;
    return (
      a.title.toLowerCase().includes(query) ||
      a.subtitleMeta.toLowerCase().includes(query)
    );
  });

  const randomIndex = Math.floor(Math.random() * SEED_PASSAGES.length);

  return {
    user: SEED_USER,
    categories: [
      "ALL",
      "RESILIENCE",
      "MEMENTO MORI",
      "CONTROL",
      "EQUANIMITY",
      "DUTY",
      "MINDFULNESS",
    ],
    activeProgress: {
      workId: 1,
      workSlug: "meditations",
      workTitle: "Meditations",
      philosopherName: "MARCUS AURELIUS",
      currentPassageId: 1,
      sectionRef: "Book II: On the River Gran Among the Quadi",
      excerpt: SEED_PASSAGES[0].excerpt,
      progressPercent: 68,
      minutesRemaining: 5,
      status: "IN_PROGRESS",
    },
    canonicalWorks: works,
    completedWorks: [],
    anthologies,
    randomFragment: SEED_PASSAGES[randomIndex],
  };
}

export function buildSeedQuotes(opts?: {
  philosopher?: string;
  tag?: string;
  mode?: string;
  q?: string;
}): QuotesResponseDto {
  const philosopher = opts?.philosopher?.trim().toLowerCase();
  const tag = opts?.tag?.trim().toLowerCase();
  const mode = opts?.mode?.trim().toLowerCase();
  const q = opts?.q?.trim().toLowerCase();

  const quotes = SEED_QUOTES.filter((item) => {
    if (philosopher && philosopher !== "all" && item.philosopherSlug !== philosopher) {
      return false;
    }
    if (mode === "saved" && !item.isBookmarked) {
      return false;
    }
    if (tag && !item.tags.some((t) => t.slug === tag)) {
      return false;
    }
    if (q) {
      const hay = `${item.body} ${item.citation} ${item.philosopherName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return {
    user: SEED_USER,
    totalContemplations: 1420,
    philosophers: SEED_PHILOSOPHERS.map((p) => ({
      id: p.id,
      slug: p.slug,
      shortName: p.shortName,
    })),
    tags: SEED_TAGS,
    quotes,
  };
}

export function buildSeedFigures(era?: string, q?: string): FiguresResponseDto {
  const normalizedEra = era?.trim().toUpperCase();
  const query = q?.trim().toLowerCase();

  const spotlight = SEED_PHILOSOPHERS.find((p) => p.isSpotlight) ?? null;

  const masters = SEED_PHILOSOPHERS.filter((p) => !p.isSpotlight)
    .filter((p) => {
      if (!normalizedEra || normalizedEra === "ALL" || normalizedEra === "ALL_ERAS") {
        return true;
      }
      return p.era === normalizedEra;
    })
    .filter((p) => {
      if (!query) return true;
      return (
        p.name.toLowerCase().includes(query) ||
        p.coreFocus.toLowerCase().includes(query) ||
        (p.masterpieceTitle?.toLowerCase().includes(query) ?? false)
      );
    });

  return {
    user: SEED_USER,
    eraCounts: {
      totalEras: 5,
      totalMasters: masters.length,
      earlyStoa: 2,
      middleStoa: 1,
      lateRoman: 3,
    },
    spotlightSage: spotlight,
    masters,
  };
}

const SEED_ANTHOLOGY_PASSAGE_IDS: Record<string, number[]> = {
  "facing-grief-and-loss": [5, 3, 8, 10],
  "mastering-the-morning-mindset": [1, 2, 4, 8],
  "navigating-anger-and-conflict": [1, 4, 11, 12],
};

export function buildSeedWorkReader(slug: string) {
  const work = SEED_WORKS.find((w) => w.slug === slug) ?? SEED_WORKS[0];
  const passages = SEED_PASSAGES.filter((p) => p.workId === work.id);
  return {
    work,
    passages: passages.length > 0 ? passages : [SEED_PASSAGES[0]],
    activeProgress:
      work.id === 1
        ? {
            workId: 1,
            workSlug: "meditations",
            workTitle: "Meditations",
            philosopherName: "MARCUS AURELIUS",
            currentPassageId: 1,
            sectionRef: "Book II: On the River Gran Among the Quadi",
            excerpt: SEED_PASSAGES[0].excerpt,
            progressPercent: 68,
            minutesRemaining: 5,
            status: "IN_PROGRESS",
          }
        : null,
  };
}

export function buildSeedAnthologyReader(slug: string) {
  const anthology =
    SEED_ANTHOLOGIES.find((a) => a.slug === slug) ?? SEED_ANTHOLOGIES[0];
  const ids = SEED_ANTHOLOGY_PASSAGE_IDS[anthology.slug] ?? [1, 2];
  const passages = ids
    .map((id) => SEED_PASSAGES.find((p) => p.id === id))
    .filter((p): p is PassageDetailDto => Boolean(p));

  return {
    anthology,
    passages: passages.length > 0 ? passages : [SEED_PASSAGES[0]],
  };
}

const SEED_EXTRA_WORKS: WorkCardDto[] = [
  {
    id: 5,
    slug: "zeno-fragments",
    title: "Stoic Fragments",
    philosopherId: 4,
    philosopherName: "Zeno of Citium",
    workTypeBadge: "FRAGMENTS",
    synopsis: "Foundational maxims recorded by Diogenes Laertius from the Painted Porch in Athens.",
    category: "EQUANIMITY",
    coverTheme: "stoa-porch",
    totalPassages: 12,
    isCanonical: false,
  },
  {
    id: 6,
    slug: "hymn-to-zeus",
    title: "Hymn to Zeus",
    philosopherId: 6,
    philosopherName: "Cleanthes of Assos",
    workTypeBadge: "POETIC ODE",
    synopsis: "Devotional Stoic verse celebrating Logos and harmony with cosmic reason.",
    category: "DUTY",
    coverTheme: "laurel",
    totalPassages: 6,
    isCanonical: false,
  },
  {
    id: 7,
    slug: "lectures-and-sayings",
    title: "Lectures & Sayings",
    philosopherId: 5,
    philosopherName: "Musonius Rufus",
    workTypeBadge: "21 DISCOURSES",
    synopsis:
      "Practical Roman Stoic lectures on moral endurance, frugality, and equal philosophical education.",
    category: "DUTY",
    coverTheme: "temple-columns",
    totalPassages: 21,
    isCanonical: false,
  },
];

export function buildSeedFigureDetail(slug: string): PhilosopherDetailResponseDto {
  const philosopher =
    SEED_PHILOSOPHERS.find((p) => p.slug === slug) ?? SEED_PHILOSOPHERS[0];
  const allWorks = [...SEED_WORKS, ...SEED_EXTRA_WORKS];
  const works = allWorks.filter((w) => w.philosopherId === philosopher.id);
  const workIds = new Set(works.map((w) => w.id));
  const passages = SEED_PASSAGES.filter((pa) => workIds.has(pa.workId));
  const quotes = SEED_QUOTES.filter((q) => q.philosopherId === philosopher.id);

  return {
    philosopher,
    works,
    passages,
    quotes,
  };
}

export function buildSeedProfile(): PractitionerProfileDto {
  const todayStr = new Date().toISOString().slice(0, 10);
  return {
    user: {
      id: SEED_USER.id,
      username: "marcus_reader",
      email: "marcus@stoa.app",
      displayName: SEED_USER.displayName,
      stoicStateBadge: SEED_USER.stoicStateBadge,
      currentStreakDays: SEED_USER.currentStreakDays,
      longestStreakDays: SEED_USER.longestStreakDays,
      avatarUrl: SEED_USER.avatarUrl,
      morningReminderTime: "07:00",
      eveningReminderTime: "21:00",
      preferredVirtue: "TEMPERANCE",
      isGuest: true,
    },
    stats: {
      totalJournalEntries: 2,
      savedQuotesCount: SEED_QUOTES.filter((q) => q.isBookmarked).length,
      worksInProgressCount: 1,
      completedWorksCount: 0,
    },
    recentActivityDates: [todayStr],
    rankProgress: {
      currentRank: "Novice",
      nextRank: "Disciple",
      daysToNextRank: Math.max(0, 3 - SEED_USER.currentStreakDays),
      milestones: [
        { name: "Novice", minDays: 0, reached: true },
        { name: "Disciple", minDays: 3, reached: false },
        { name: "Prokopton", minDays: 7, reached: false },
        { name: "Enkrateia", minDays: 14, reached: false },
        { name: "Ataraxia", minDays: 30, reached: false },
        { name: "Apatheia", minDays: 60, reached: false },
        { name: "Sophos", minDays: 100, reached: false },
        { name: "Eudaimonia", minDays: 180, reached: false },
      ],
    },
  };
}
