import type { APIRoute } from "astro";

const BASE = process.env.API_URL ?? "http://localhost:3001";

/** Proxy JSON export through the web server so the HttpOnly session cookie is forwarded server-side. */
export const GET: APIRoute = async ({ request, cookies }) => {
  const session = cookies.get("gmaps_session")?.value;
  if (!session) return new Response("Login diperlukan.", { status: 401 });
  const qs = new URL(request.url).search;
  const upstream = await fetch(`${BASE}/api/exports/businesses.json${qs}`, {
    headers: { cookie: `gmaps_session=${session}` },
  });
  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="businesses.json"',
    },
  });
};
