import { describe, expect, it } from "vitest";
import {
  blindImposterWords,
  charadesDatabase,
  drawGuessDatabase,
  mindGameDatabase,
  quickfireDatabase,
  whoAmIDatabase,
  DATABASE_TARGET,
} from "./databases";

describe("RANDOM content databases", () => {
  it("provides at least 300 entries for every game database", () => {
    expect(charadesDatabase.length).toBeGreaterThanOrEqual(DATABASE_TARGET);
    expect(drawGuessDatabase.length).toBeGreaterThanOrEqual(DATABASE_TARGET);
    expect(mindGameDatabase.length).toBeGreaterThanOrEqual(DATABASE_TARGET);
    expect(quickfireDatabase.length).toBeGreaterThanOrEqual(DATABASE_TARGET);
    expect(whoAmIDatabase.length).toBeGreaterThanOrEqual(DATABASE_TARGET);
  });

  it("provides at least 300 entries in every Blind Imposter category", () => {
    const counts = blindImposterWords.reduce<Record<string, number>>((result, entry) => {
      result[entry.category] = (result[entry.category] ?? 0) + 1;
      return result;
    }, {});
    expect(Object.keys(counts).length).toBeGreaterThan(0);
    for (const count of Object.values(counts)) {
      expect(count).toBeGreaterThanOrEqual(DATABASE_TARGET);
    }
  });

  it("does not contain duplicate entries in each top-level database", () => {
    expect(new Set(charadesDatabase.map((entry) => entry.prompt)).size).toBe(charadesDatabase.length);
    expect(new Set(drawGuessDatabase.map((entry) => entry.prompt)).size).toBe(drawGuessDatabase.length);
    expect(new Set(mindGameDatabase.map((entry) => entry.prompt)).size).toBe(mindGameDatabase.length);
    expect(new Set(quickfireDatabase.map((entry) => entry.question)).size).toBe(quickfireDatabase.length);
    expect(new Set(whoAmIDatabase.map((entry) => entry.prompt)).size).toBe(whoAmIDatabase.length);
  });
});
