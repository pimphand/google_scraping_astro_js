import { afterAll, describe, expect, it } from "vitest";
import { app } from "./index.js";

const ready = app.ready();

afterAll(async () => {
  await app.close();
});

describe("auth rate limit", () => {
  it("returns 429 on login after the per-route limit is exceeded", async () => {
    await ready;
    const limit = Number(process.env.AUTH_RATE_LIMIT_MAX ?? 10);
    const statuses: number[] = [];
    for (let i = 0; i < limit + 1; i++) {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/login",
        remoteAddress: "203.0.113.50",
        payload: { email: "nobody@example.com", password: "wrong-password" },
      });
      statuses.push(res.statusCode);
    }
    // Before the limit, the request reaches the handler (503 without DB, or 401 with DB).
    expect(statuses.slice(0, limit).every((s) => s !== 429)).toBe(true);
    expect(statuses[limit]).toBe(429);
  });
});
