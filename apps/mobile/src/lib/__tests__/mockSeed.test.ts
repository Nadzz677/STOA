import { describe, expect, it } from "vitest";
import {
  buildSeedAnthologyReader,
  buildSeedFigureDetail,
  buildSeedFigures,
  buildSeedLibrary,
  buildSeedProfile,
  buildSeedQuotes,
  buildSeedToday,
  buildSeedWorkReader,
  SEED_ANTHOLOGIES,
  SEED_PHILOSOPHERS,
  SEED_WORKS,
} from "../mockSeed";

describe("STOA canonical seed fixtures", () => {
  it("provides full Today companion data", () => {
    const today = buildSeedToday();
    expect(today.user.currentStreakDays).toBe(42);
    expect(today.dailyVirtue.name).toBe("TEMPERANCE");
    expect(today.axiomOfTheDay.philosopherName).toBe("Marcus Aurelius");
    expect(today.dailyDiscourse.bodyText.length).toBeGreaterThan(50);
  });

  it("returns ordered passages for every canonical work", () => {
    for (const work of SEED_WORKS) {
      const reader = buildSeedWorkReader(work.slug);
      expect(reader.work.slug).toBe(work.slug);
      expect(reader.passages.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("returns curated passages for every thematic anthology", () => {
    for (const anthology of SEED_ANTHOLOGIES) {
      const reader = buildSeedAnthologyReader(anthology.slug);
      expect(reader.anthology.slug).toBe(anthology.slug);
      expect(reader.passages.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("filters Library works by category and search query", () => {
    const controlLib = buildSeedLibrary("CONTROL");
    expect(controlLib.canonicalWorks.every((w) => w.category === "CONTROL")).toBe(true);
    expect(controlLib.canonicalWorks.some((w) => w.slug === "enchiridion")).toBe(true);

    const senecaSearch = buildSeedLibrary("ALL", "Seneca");
    expect(senecaSearch.canonicalWorks.length).toBe(2);
  });

  it("filters Quotes by philosopher, tag, saved mode, and keyword", () => {
    const epictetusQuotes = buildSeedQuotes({ philosopher: "epictetus" });
    expect(epictetusQuotes.quotes.length).toBe(1);
    expect(epictetusQuotes.quotes[0].citation).toContain("ENCHIRIDION");

    const mindsetQuotes = buildSeedQuotes({ tag: "mindset" });
    expect(mindsetQuotes.quotes.length).toBeGreaterThanOrEqual(2);

    const savedQuotes = buildSeedQuotes({ mode: "saved" });
    expect(savedQuotes.quotes.every((q) => q.isBookmarked)).toBe(true);
  });

  it("returns complete detail records for all 6 Stoic philosophers", () => {
    const figures = buildSeedFigures("EARLY_STOA");
    expect(figures.masters.every((m) => m.era === "EARLY_STOA")).toBe(true);

    for (const sage of SEED_PHILOSOPHERS) {
      const detail = buildSeedFigureDetail(sage.slug);
      expect(detail.philosopher.slug).toBe(sage.slug);
      expect(detail.works.length).toBeGreaterThanOrEqual(1);
      expect(detail.passages.length).toBeGreaterThanOrEqual(1);
      expect(detail.quotes.length).toBeGreaterThanOrEqual(1);
    }
  });

  it("computes practitioner profile rank roadmap and stats", () => {
    const profile = buildSeedProfile();
    expect(profile.rankProgress.currentRank).toBe("Ataraxia");
    expect(profile.rankProgress.nextRank).toBe("Apatheia");
    expect(profile.rankProgress.daysToNextRank).toBe(8);
    expect(profile.rankProgress.milestones).toHaveLength(4);
  });
});
