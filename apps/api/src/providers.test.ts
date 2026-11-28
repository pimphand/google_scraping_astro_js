import { describe, expect, it, vi } from "vitest";

vi.stubEnv("DATABASE_URL", "");
vi.stubEnv("PROVIDER", "mock");

const { app } = await import("./index.js");

describe("providers status", () => {
  it("reports the active source without leaking secrets", async () => {
    const res = await app.inject({ method: "GET", url: "/api/providers/status" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as Record<string, unknown>;
    expect(body.active).toBe("mock");
    expect(body.requested).toBe("mock");
    expect(typeof body.googleConfigured).toBe("boolean");
    expect(JSON.stringify(body)).not.toMatch(/AIza|sk-/);
  });

  it("keeps the API available when the configured provider is unsupported", async () => {
    vi.stubEnv("PROVIDER", "retired_provider");
    vi.resetModules();
    const { app: disabledApp } = await import("./index.js");
    try {
      const status = await disabledApp.inject({ url: "/api/providers/status" });
      expect(status.json()).toMatchObject({ active: "disabled", fallbackReason: null });
      const { signToken } = await import("./auth.js");
      const result = await disabledApp.inject({
        method: "POST",
        url: "/api/jobs",
        headers: { cookie: `gmaps_session=${signToken("operator-id", ["operator"])}` },
        payload: { type: "city", city: "Surabaya", keyword: "kopi" },
      });
      expect(result.statusCode).toBe(503);
    } finally {
      await disabledApp.close();
      vi.stubEnv("PROVIDER", "mock");
    }
  });
});
