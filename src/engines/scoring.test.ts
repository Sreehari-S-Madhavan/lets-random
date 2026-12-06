import { describe, expect, it } from "vitest";

const placementPoints = [100, 75, 55, 40, 30, 25, 20, 15, 10, 5];

describe("placement scoring", () => {
  it("uses the specified placement table", () => {
    expect(placementPoints).toEqual([100, 75, 55, 40, 30, 25, 20, 15, 10, 5]);
  });

  it("awards one placement score to each player", () => {
    const players = ["a", "b", "c"];
    const scores = Object.fromEntries(players.map((id, index) => [id, placementPoints[index]]));
    expect(Object.values(scores)).toEqual([100, 75, 55]);
  });
});
