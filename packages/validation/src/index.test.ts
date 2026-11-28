import { describe, expect, it } from "vitest";
import { bulkSearchSchema, citySearchSchema, coordinatesSearchSchema, loginSchema, registerSchema } from "./index.js";

describe("validation", () => {
  it("accepts minimal city search", () => {
    const r = citySearchSchema.safeParse({ city: "Surabaya", keyword: "Coffee Shop" });
    expect(r.success).toBe(true);
  });
  it("rejects empty city", () => {
    expect(citySearchSchema.safeParse({ city: "", keyword: "kopi" }).success).toBe(false);
  });
  it("rejects out-of-range lat", () => {
    expect(
      coordinatesSearchSchema.safeParse({ lat: 999, lng: 112, keyword: "kopi" }).success,
    ).toBe(false);
  });
  it("rejects bad register/login", () => {
    expect(registerSchema.safeParse({ email: "a@b.com", password: "short" }).success).toBe(false);
    expect(registerSchema.safeParse({ email: "a@b.com", password: "password123" }).success).toBe(true);
    expect(loginSchema.safeParse({ email: "not-email", password: "x" }).success).toBe(false);
  });
  it("caps bulk combos", () => {
    const cities = Array.from({ length: 30 }, (_, i) => `city${i}`);
    expect(
      bulkSearchSchema.safeParse({ cities, keywords: ["kopi"] }).success,
    ).toBe(false);
  });
});
