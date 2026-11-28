import { describe, expect, it } from "vitest";
import { scoreBusiness } from "./scoring.js";
import { csvCell } from "./exports.js";

describe("scoreBusiness", () => {
  it("scores completeness", () => {
    expect(scoreBusiness({ phone: null, website: null, rating: null, reviewCount: null })).toBe(0);
    expect(scoreBusiness({ phone: "1", website: "w", rating: 4.6, reviewCount: 120 })).toBe(85);
    expect(scoreBusiness({ phone: "1", website: "w", rating: 4.0, reviewCount: 200 })).toBeLessThanOrEqual(100);
  });
});

describe("csvCell", () => {
  it("neutralizes formulas and quotes", () => {
    expect(csvCell("=cmd")).toBe("'=cmd");
    expect(csvCell("+1")).toBe("'+1");
    expect(csvCell("a,b")).toBe('"a,b"');
    expect(csvCell(null)).toBe("");
  });
});
