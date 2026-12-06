import type {
  AnthologyCardDto,
  FiguresResponseDto,
  LibraryResponseDto,
  PassageDetailDto,
  PhilosopherProfileDto,
  QuoteDto,
  QuotesResponseDto,
  TagDto,
  TodayResponseDto,
  WorkCardDto,
  WorkReaderResponseDto,
} from "../types/api";

export interface PreviewStagedChange {
  id: number;
  entityType: string;
  action: string;
  targetId: number | null;
  summary: string;
  payload: Record<string, unknown> | null;
}

let pendingStagedChanges: PreviewStagedChange[] = [];

export function setPreviewStagedChanges(changes: PreviewStagedChange[]): void {
  pendingStagedChanges = changes;
}

export function getPreviewStagedChanges(): PreviewStagedChange[] {
  return pendingStagedChanges;
}

function asString(v: unknown, fallback = ""): string {
  return typeof v === "string" ? v : fallback;
}

function asNumber(v: unknown, fallback = 0): number {
  return typeof v === "number" && Number.isFinite(v) ? v : fallback;
}

function asBoolean(v: unknown, fallback = false): boolean {
  return typeof v === "boolean" ? v : fallback;
}

function slugify(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function localTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function applyStagedToday(dto: TodayResponseDto): TodayResponseDto {
  const changes = pendingStagedChanges;
  if (changes.length === 0) return dto;

  let next = { ...dto };
  const todayStr = localTodayIso();

  for (const ch of changes) {
    if (ch.entityType === "CURATION" && (ch.action === "CREATE" || ch.action === "UPDATE") && ch.payload) {
      const status = asString(ch.payload.status).toUpperCase();
      const pubDate = asString(ch.payload.publishDate);
      if (pubDate === todayStr || status === "PUBLISHED") {
        const virtue = asString(ch.payload.virtue, next.dailyVirtue.name).toUpperCase();
        const virtueGreek = asString(ch.payload.virtueGreek, next.dailyVirtue.greekTerm);
        const sourceCitation = asString(ch.payload.sourceCitation, next.axiomOfTheDay.citation);
        const axiomText = asString(ch.payload.axiomText, next.axiomOfTheDay.body);
        const discourseTitle = asString(ch.payload.discourseTitle, next.dailyDiscourse.title);
        const discourseBody = asString(ch.payload.discourseBody, next.dailyDiscourse.bodyText);
        const estimatedReadMinutes = asNumber(
          ch.payload.estimatedReadMinutes,
          next.dailyDiscourse.estimatedReadMinutes
        );

        next = {
          ...next,
          dailyVirtue: {
            ...next.dailyVirtue,
            name: virtue,
            greekTerm: virtueGreek,
          },
          axiomOfTheDay: {
            ...next.axiomOfTheDay,
            citation: sourceCitation,
            body: axiomText,
            virtue,
            virtueGreek,
          },
          dailyDiscourse: {
            ...next.dailyDiscourse,
            sectionRef: sourceCitation,
            title: discourseTitle,
            excerpt: discourseBody.slice(0, 180),
            bodyText: discourseBody,
            estimatedReadMinutes,
          },
        };
      }
    } else if (
      ch.entityType === "QUOTE" &&
      ch.action === "UPDATE" &&
      ch.targetId === next.axiomOfTheDay.id &&
      ch.payload
    ) {
      next = {
        ...next,
        axiomOfTheDay: {
          ...next.axiomOfTheDay,
          citation: asString(ch.payload.citation, next.axiomOfTheDay.citation),
          body: asString(ch.payload.body, next.axiomOfTheDay.body),
          virtue: asString(ch.payload.virtue, next.axiomOfTheDay.virtue),
          virtueGreek: asString(ch.payload.virtueGreek, next.axiomOfTheDay.virtueGreek),
        },
      };
    } else if (
      ch.entityType === "PASSAGE" &&
      ch.action === "UPDATE" &&
      ch.targetId === next.dailyDiscourse.id &&
      ch.payload
    ) {
      next = {
        ...next,
        dailyDiscourse: {
          ...next.dailyDiscourse,
          sectionRef: asString(ch.payload.sectionRef, next.dailyDiscourse.sectionRef),
          title: asString(ch.payload.title, next.dailyDiscourse.title),
          excerpt: asString(ch.payload.excerpt, next.dailyDiscourse.excerpt),
          bodyText: asString(ch.payload.bodyText, next.dailyDiscourse.bodyText),
          estimatedReadMinutes: asNumber(
            ch.payload.estimatedReadMinutes,
            next.dailyDiscourse.estimatedReadMinutes
          ),
        },
      };
    }
  }

  return next;
}

export function applyStagedLibrary(
  dto: LibraryResponseDto,
  params?: { category?: string; q?: string }
): LibraryResponseDto {
  const changes = pendingStagedChanges;
  if (changes.length === 0) return dto;

  let works: WorkCardDto[] = [...dto.canonicalWorks];
  let anthologies: AnthologyCardDto[] = [...dto.anthologies];

  const philosopherNameById = new Map<number, string>();
  for (const w of works) {
    philosopherNameById.set(w.philosopherId, w.philosopherName);
  }

  for (const ch of changes) {
    if (ch.entityType === "WORK") {
      if (ch.action === "CREATE" && ch.payload) {
        const title = asString(ch.payload.title, "Staged Work");
        const pid = asNumber(ch.payload.philosopherId, 1);
        works.unshift({
          id: -ch.id,
          slug: asString(ch.payload.slug) || slugify(title) || `staged-work-${ch.id}`,
          title,
          philosopherId: pid,
          philosopherName: philosopherNameById.get(pid) ?? "Stoic Sage",
          workTypeBadge: asString(ch.payload.workTypeBadge, "STAGED"),
          synopsis: asString(ch.payload.synopsis),
          category: asString(ch.payload.category, "RESILIENCE"),
          coverTheme: asString(ch.payload.coverTheme, "marble-bust"),
          totalPassages: 0,
          isCanonical: asBoolean(ch.payload.isCanonical, true),
        });
      } else if (ch.action === "UPDATE" && ch.targetId !== null && ch.payload) {
        works = works.map((w) => {
          if (w.id !== ch.targetId) return w;
          const pid = asNumber(ch.payload?.philosopherId, w.philosopherId);
          return {
            ...w,
            slug: asString(ch.payload?.slug, w.slug),
            title: asString(ch.payload?.title, w.title),
            philosopherId: pid,
            philosopherName: philosopherNameById.get(pid) ?? w.philosopherName,
            workTypeBadge: asString(ch.payload?.workTypeBadge, w.workTypeBadge),
            synopsis: asString(ch.payload?.synopsis, w.synopsis),
            category: asString(ch.payload?.category, w.category),
            coverTheme: asString(ch.payload?.coverTheme, w.coverTheme),
            isCanonical: asBoolean(ch.payload?.isCanonical, w.isCanonical),
          };
        });
      } else if (ch.action === "DELETE" && ch.targetId !== null) {
        works = works.filter((w) => w.id !== ch.targetId);
      }
    } else if (ch.entityType === "ANTHOLOGY") {
      if (ch.action === "CREATE" && ch.payload) {
        const title = asString(ch.payload.title, "Staged Anthology");
        anthologies.push({
          id: -ch.id,
          slug: asString(ch.payload.slug) || slugify(title) || `staged-anthology-${ch.id}`,
          title,
          subtitleMeta: asString(ch.payload.subtitleMeta),
          description:
            typeof ch.payload.description === "string" ? ch.payload.description : null,
          iconKey: asString(ch.payload.iconKey, "scroll"),
          curatedCount: asNumber(ch.payload.curatedCount, 1),
        });
      } else if (ch.action === "UPDATE" && ch.targetId !== null && ch.payload) {
        anthologies = anthologies.map((a) =>
          a.id !== ch.targetId
            ? a
            : {
                ...a,
                slug: asString(ch.payload?.slug, a.slug),
                title: asString(ch.payload?.title, a.title),
                subtitleMeta: asString(ch.payload?.subtitleMeta, a.subtitleMeta),
                description:
                  typeof ch.payload?.description === "string"
                    ? ch.payload.description
                    : a.description,
                iconKey: asString(ch.payload?.iconKey, a.iconKey),
                curatedCount: asNumber(ch.payload?.curatedCount, a.curatedCount),
              }
        );
      } else if (ch.action === "DELETE" && ch.targetId !== null) {
        anthologies = anthologies.filter((a) => a.id !== ch.targetId);
      }
    }
  }

  if (params?.category && params.category !== "ALL") {
    works = works.filter((w) => w.category === params.category);
  }
  if (params?.q?.trim()) {
    const q = params.q.trim().toLowerCase();
    works = works.filter(
      (w) =>
        w.title.toLowerCase().includes(q) ||
        w.philosopherName.toLowerCase().includes(q) ||
        w.synopsis.toLowerCase().includes(q)
    );
  }

  return {
    ...dto,
    canonicalWorks: works,
    anthologies,
  };
}

export function applyStagedWorkReader(dto: WorkReaderResponseDto): WorkReaderResponseDto {
  const changes = pendingStagedChanges;
  if (changes.length === 0) return dto;

  let work = { ...dto.work };
  let passages: PassageDetailDto[] = [...dto.passages];

  for (const ch of changes) {
    if (ch.entityType === "WORK" && ch.action === "UPDATE" && ch.targetId === work.id && ch.payload) {
      work = {
        ...work,
        title: asString(ch.payload.title, work.title),
        workTypeBadge: asString(ch.payload.workTypeBadge, work.workTypeBadge),
        synopsis: asString(ch.payload.synopsis, work.synopsis),
        category: asString(ch.payload.category, work.category),
      };
    } else if (ch.entityType === "PASSAGE") {
      if (ch.action === "CREATE" && ch.payload && asNumber(ch.payload.workId) === work.id) {
        passages.push({
          id: -ch.id,
          workId: work.id,
          workTitle: work.title,
          philosopherName: work.philosopherName,
          sectionRef: asString(ch.payload.sectionRef, "Staged Section"),
          title: asString(ch.payload.title, "Staged Passage"),
          excerpt: asString(ch.payload.excerpt),
          bodyText: asString(ch.payload.bodyText),
          estimatedReadMinutes: asNumber(ch.payload.estimatedReadMinutes, 3),
          audioDurationSeconds: null,
          category: asString(ch.payload.category, work.category),
        });
      } else if (ch.action === "UPDATE" && ch.targetId !== null && ch.payload) {
        passages = passages.map((pa) =>
          pa.id !== ch.targetId
            ? pa
            : {
                ...pa,
                sectionRef: asString(ch.payload?.sectionRef, pa.sectionRef),
                title: asString(ch.payload?.title, pa.title),
                excerpt: asString(ch.payload?.excerpt, pa.excerpt),
                bodyText: asString(ch.payload?.bodyText, pa.bodyText),
                estimatedReadMinutes: asNumber(
                  ch.payload?.estimatedReadMinutes,
                  pa.estimatedReadMinutes
                ),
                category: asString(ch.payload?.category, pa.category),
              }
        );
      } else if (ch.action === "DELETE" && ch.targetId !== null) {
        passages = passages.filter((pa) => pa.id !== ch.targetId);
      }
    }
  }

  return {
    ...dto,
    work: { ...work, totalPassages: passages.length },
    passages,
  };
}

export function applyStagedQuotes(
  dto: QuotesResponseDto,
  params?: { philosopher?: string; tag?: string; mode?: string; q?: string }
): QuotesResponseDto {
  const changes = pendingStagedChanges;
  if (changes.length === 0) return dto;

  let tags: TagDto[] = [...dto.tags];
  let quotes: QuoteDto[] = [...dto.quotes];

  const chipById = new Map(dto.philosophers.map((p) => [p.id, p]));
  const quoteMetaByPhilosopherId = new Map<
    number,
    { slug: string; name: string; shortName: string }
  >();
  for (const q of quotes) {
    quoteMetaByPhilosopherId.set(q.philosopherId, {
      slug: q.philosopherSlug,
      name: q.philosopherName,
      shortName: q.philosopherShortName,
    });
  }

  for (const ch of changes) {
    if (ch.entityType === "TAG") {
      if (ch.action === "CREATE" && ch.payload) {
        const name = asString(ch.payload.name, "Staged");
        tags.push({
          id: -ch.id,
          slug: slugify(name) || `staged-tag-${ch.id}`,
          name,
          category: asString(ch.payload.category, "THEME"),
        });
      } else if (ch.action === "DELETE" && ch.targetId !== null) {
        tags = tags.filter((t) => t.id !== ch.targetId);
        quotes = quotes.map((q) => ({
          ...q,
          tags: q.tags.filter((t) => t.id !== ch.targetId),
        }));
      }
    } else if (ch.entityType === "QUOTE") {
      if (ch.action === "CREATE" && ch.payload) {
        const pid = asNumber(ch.payload.philosopherId, 1);
        const meta = quoteMetaByPhilosopherId.get(pid);
        const chip = chipById.get(pid);
        const tagIds = Array.isArray(ch.payload.tagIds)
          ? ch.payload.tagIds.filter((id): id is number => typeof id === "number")
          : [];
        quotes.unshift({
          id: -ch.id,
          philosopherId: pid,
          philosopherSlug: chip?.slug ?? meta?.slug ?? "marcus-aurelius",
          philosopherName: meta?.name ?? chip?.shortName ?? "Stoic Sage",
          philosopherShortName: chip?.shortName ?? meta?.shortName ?? "Stoic Sage",
          citation: asString(ch.payload.citation, "Staged Citation"),
          sourceSubtitle:
            typeof ch.payload.sourceSubtitle === "string" ? ch.payload.sourceSubtitle : null,
          body: asString(ch.payload.body),
          virtue: asString(ch.payload.virtue, "WISDOM"),
          virtueGreek: asString(ch.payload.virtueGreek, "Phronesis"),
          audioDurationSeconds: null,
          favoritesCount: 0,
          isEditorsAxiom: asBoolean(ch.payload.isEditorsAxiom, false),
          isBookmarked: false,
          tags: tags.filter((t) => tagIds.includes(t.id)),
        });
      } else if (ch.action === "UPDATE" && ch.targetId !== null && ch.payload) {
        const tagIds = Array.isArray(ch.payload.tagIds)
          ? ch.payload.tagIds.filter((id): id is number => typeof id === "number")
          : null;
        quotes = quotes.map((q) => {
          if (q.id !== ch.targetId) return q;
          const pid = asNumber(ch.payload?.philosopherId, q.philosopherId);
          const meta = quoteMetaByPhilosopherId.get(pid);
          const chip = chipById.get(pid);
          return {
            ...q,
            philosopherId: pid,
            philosopherSlug: chip?.slug ?? meta?.slug ?? q.philosopherSlug,
            philosopherName: meta?.name ?? chip?.shortName ?? q.philosopherName,
            philosopherShortName: chip?.shortName ?? meta?.shortName ?? q.philosopherShortName,
            citation: asString(ch.payload?.citation, q.citation),
            sourceSubtitle:
              typeof ch.payload?.sourceSubtitle === "string"
                ? ch.payload.sourceSubtitle
                : q.sourceSubtitle,
            body: asString(ch.payload?.body, q.body),
            virtue: asString(ch.payload?.virtue, q.virtue),
            virtueGreek: asString(ch.payload?.virtueGreek, q.virtueGreek),
            isEditorsAxiom: asBoolean(ch.payload?.isEditorsAxiom, q.isEditorsAxiom),
            tags: tagIds ? tags.filter((t) => tagIds.includes(t.id)) : q.tags,
          };
        });
      } else if (ch.action === "DELETE" && ch.targetId !== null) {
        quotes = quotes.filter((q) => q.id !== ch.targetId);
      }
    }
  }

  if (params?.philosopher && params.philosopher !== "all") {
    quotes = quotes.filter((q) => q.philosopherSlug === params.philosopher);
  }
  if (params?.tag) {
    quotes = quotes.filter((q) => q.tags.some((t) => t.slug === params.tag));
  }
  if (params?.mode === "saved") {
    quotes = quotes.filter((q) => q.isBookmarked);
  }
  if (params?.q?.trim()) {
    const query = params.q.trim().toLowerCase();
    quotes = quotes.filter(
      (q) =>
        q.body.toLowerCase().includes(query) ||
        q.citation.toLowerCase().includes(query) ||
        q.philosopherName.toLowerCase().includes(query)
    );
  }

  return {
    ...dto,
    totalContemplations: quotes.length,
    tags,
    quotes,
  };
}

export function applyStagedFigures(
  dto: FiguresResponseDto,
  params?: { era?: string; q?: string }
): FiguresResponseDto {
  const changes = pendingStagedChanges;
  if (changes.length === 0) return dto;

  let masters: PhilosopherProfileDto[] = [...dto.masters];
  let spotlightSage = dto.spotlightSage ? { ...dto.spotlightSage } : null;

  for (const ch of changes) {
    if (ch.entityType !== "PHILOSOPHER") continue;
    if (ch.action === "CREATE" && ch.payload) {
      const name = asString(ch.payload.name, "Staged Philosopher");
      const created: PhilosopherProfileDto = {
        id: -ch.id,
        slug: asString(ch.payload.slug) || slugify(name) || `staged-sage-${ch.id}`,
        name,
        shortName: asString(ch.payload.shortName, name),
        roleEpithet: asString(ch.payload.roleEpithet),
        era: asString(ch.payload.era, "LATE_ROMAN"),
        eraLabel: asString(ch.payload.eraLabel, "Roman Stoa"),
        originCity:
          typeof ch.payload.originCity === "string" ? ch.payload.originCity : null,
        lifespan: asString(ch.payload.lifespan),
        sortYear: asNumber(ch.payload.sortYear, 0),
        bio: asString(ch.payload.bio),
        coreFocus: asString(ch.payload.coreFocus),
        spotlightQuote:
          typeof ch.payload.spotlightQuote === "string" ? ch.payload.spotlightQuote : null,
        spotlightQuoteRef:
          typeof ch.payload.spotlightQuoteRef === "string"
            ? ch.payload.spotlightQuoteRef
            : null,
        masterpieceLabel:
          typeof ch.payload.masterpieceLabel === "string"
            ? ch.payload.masterpieceLabel
            : null,
        masterpieceTitle:
          typeof ch.payload.masterpieceTitle === "string"
            ? ch.payload.masterpieceTitle
            : null,
        masterpieceMeta:
          typeof ch.payload.masterpieceMeta === "string" ? ch.payload.masterpieceMeta : null,
        avatarUrl: null,
        booksDisplayCount: 0,
        passagesDisplayCount: 0,
        quotesDisplayCount: 0,
        isSpotlight: asBoolean(ch.payload.isSpotlight, false),
      };
      masters.push(created);
      if (created.isSpotlight) spotlightSage = created;
    } else if (ch.action === "UPDATE" && ch.targetId !== null && ch.payload) {
      const applyUpdate = (p: PhilosopherProfileDto): PhilosopherProfileDto =>
        p.id !== ch.targetId
          ? p
          : {
              ...p,
              slug: asString(ch.payload?.slug, p.slug),
              name: asString(ch.payload?.name, p.name),
              shortName: asString(ch.payload?.shortName, p.shortName),
              roleEpithet: asString(ch.payload?.roleEpithet, p.roleEpithet),
              era: asString(ch.payload?.era, p.era),
              eraLabel: asString(ch.payload?.eraLabel, p.eraLabel),
              originCity:
                typeof ch.payload?.originCity === "string"
                  ? ch.payload.originCity
                  : p.originCity,
              lifespan: asString(ch.payload?.lifespan, p.lifespan),
              sortYear: asNumber(ch.payload?.sortYear, p.sortYear),
              bio: asString(ch.payload?.bio, p.bio),
              coreFocus: asString(ch.payload?.coreFocus, p.coreFocus),
              spotlightQuote:
                typeof ch.payload?.spotlightQuote === "string"
                  ? ch.payload.spotlightQuote
                  : p.spotlightQuote,
              spotlightQuoteRef:
                typeof ch.payload?.spotlightQuoteRef === "string"
                  ? ch.payload.spotlightQuoteRef
                  : p.spotlightQuoteRef,
              masterpieceLabel:
                typeof ch.payload?.masterpieceLabel === "string"
                  ? ch.payload.masterpieceLabel
                  : p.masterpieceLabel,
              masterpieceTitle:
                typeof ch.payload?.masterpieceTitle === "string"
                  ? ch.payload.masterpieceTitle
                  : p.masterpieceTitle,
              masterpieceMeta:
                typeof ch.payload?.masterpieceMeta === "string"
                  ? ch.payload.masterpieceMeta
                  : p.masterpieceMeta,
              isSpotlight: asBoolean(ch.payload?.isSpotlight, p.isSpotlight),
            };
      masters = masters.map(applyUpdate);
      if (spotlightSage) spotlightSage = applyUpdate(spotlightSage);
    } else if (ch.action === "DELETE" && ch.targetId !== null) {
      masters = masters.filter((p) => p.id !== ch.targetId);
      if (spotlightSage?.id === ch.targetId) spotlightSage = masters[0] ?? null;
    }
  }

  const totalMasters = masters.length;
  const earlyStoa = masters.filter((p) => p.era === "EARLY_STOA").length;
  const middleStoa = masters.filter((p) => p.era === "MIDDLE_STOA").length;
  const lateRoman = masters.filter((p) => p.era === "LATE_ROMAN").length;

  if (params?.era && params.era !== "ALL_ERAS") {
    masters = masters.filter((p) => p.era === params.era);
  }
  if (params?.q?.trim()) {
    const q = params.q.trim().toLowerCase();
    masters = masters.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.roleEpithet.toLowerCase().includes(q) ||
        p.coreFocus.toLowerCase().includes(q)
    );
  }

  return {
    ...dto,
    eraCounts: {
      ...dto.eraCounts,
      totalMasters,
      earlyStoa,
      middleStoa,
      lateRoman,
    },
    spotlightSage,
    masters,
  };
}
