import type { APIRoute } from "astro";

const BASE = process.env.API_URL ?? "http://localhost:3001";

/** Proxy polling status maps-job: browser memanggil /api/... di :3000, diteruskan ke API :3001 + cookie sesi. */
export const GET: APIRoute = async ({ request, cookies, params }) => {
  const session = cookies.get("gmaps_session")?.value;
  if (!session) return new Response(JSON.stringify({ error: "Login diperlukan." }), { status: 401 });
  const upstream = await fetch(`${BASE}/api/jobs/maps/${encodeURIComponent(params.id ?? "")}`, {
    headers: { cookie: `gmaps_session=${session}` },
  });
  const body = await upstream.text();
  return new Response(body, {
    status: upstream.status,
    headers: { "content-type": "application/json" },
  });
};
