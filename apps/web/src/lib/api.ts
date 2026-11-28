const BASE = process.env.API_URL ?? "http://localhost:3001";

export interface ApiCtx {
  cookie?: string;
  redirect?: (path: string) => Response;
}

/** Server-side API call, forwards gmaps_session. Returns {status, data}. */
export async function api(
  ctx: ApiCtx,
  path: string,
  init?: { method?: string; body?: unknown },
): Promise<{ status: number; data: never }> {
  const res = await fetch(BASE + path, {
    method: init?.method ?? "GET",
    headers: {
      ...(init?.body ? { "content-type": "application/json" } : {}),
      ...(ctx.cookie ? { cookie: ctx.cookie } : {}),
    },
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const text = await res.text();
  let data: never;
  try {
    data = JSON.parse(text) as never;
  } catch {
    data = text as never;
  }
  return { status: res.status, data };
}

export function sessionCookie(astro: { cookies: { get(n: string): { value: string } | undefined } }): ApiCtx {
  return { cookie: astro.cookies.get("gmaps_session")?.value ? `gmaps_session=${astro.cookies.get("gmaps_session")!.value}` : undefined };
}
