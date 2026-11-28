import { describe, expect, it } from "vitest";
import {
  getSessionCookie,
  hashPassword,
  hasRole,
  signToken,
  verifyPassword,
  verifyToken,
} from "./auth.js";

describe("password", () => {
  it("verifies correct password, rejects wrong", () => {
    const h = hashPassword("secret123");
    expect(verifyPassword("secret123", h)).toBe(true);
    expect(verifyPassword("wrong", h)).toBe(false);
  });
});

describe("token", () => {
  it("roundtrips and rejects tampered", () => {
    const t = signToken("u1", ["operator"]);
    expect(verifyToken(t)?.sub).toBe("u1");
    expect(verifyToken(t + "x")).toBeNull();
  });
});

describe("rbac", () => {
  it("operator passes operator, viewer does not", () => {
    expect(hasRole({ userId: "u", roles: ["operator"] }, "operator")).toBe(true);
    expect(hasRole({ userId: "u", roles: ["viewer"] }, "operator")).toBe(false);
    expect(hasRole({ userId: "u", roles: ["super_admin"] }, "viewer")).toBe(true);
    expect(hasRole(null, "viewer")).toBe(false);
  });
  it("parses session cookie", () => {
    expect(getSessionCookie({ headers: { cookie: "a=1; gmaps_session=abc; b=2" } })).toBe("abc");
    expect(getSessionCookie({ headers: {} })).toBeNull();
  });
});
