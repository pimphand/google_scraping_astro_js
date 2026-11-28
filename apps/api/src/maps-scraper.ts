import { createHash } from "node:crypto";
import { chromium, errors, type Page } from "playwright";
import { parseMapsUrl, type Business, type BusinessData } from "@gmaps/providers";

export function searchUrl(input: unknown): string {
  if (typeof input !== "string" || input.length > 2048) throw new Error("URL pencarian tidak valid.");
  const url = new URL(input);
  const parsed = parseMapsUrl(input);
  const match = /^\/maps\/search\/([^/]+)\/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(\d+)z(?:\/data=![^/]+)?\/?$/.exec(url.pathname);
  if (url.origin !== "https://www.google.com" || url.username || url.password || !match ||
      parsed.lat == null || parsed.lng == null || !parsed.keyword?.trim() || Number(match[4]) < 1 || Number(match[4]) > 21)
    throw new Error("Gunakan URL pencarian Google Maps berkoordinat.");
  return url.origin + url.pathname;
}

export class AccessBlocked extends Error {}

// Kota sering tidak punya itemprop addressLocality di panel Google. Ambil dari segmen alamat:
// "Jl. X, Kelurahan, Kecamatan, Kota, Provinsi Kode Pos" → segmen kedua dari belakang (tanpa kode pos).
export function cityFromAddress(address: string | null | undefined): string | null {
  if (!address) return null;
  const parts = address.split(",").map(p => p.trim()).filter(Boolean);
  if (parts.length < 2) return null;
  const city = parts[parts.length - 2].replace(/^(kota|kabupaten|kab\.?)\s+/i, "").trim();
  return city && !/\d/.test(city) ? city : null;
}

export async function readListings(page: Page, accessBlocked = () => false, onProgress = (_progress: {total:number;processed:number}) => {}) {
  const feed = page.getByRole("feed").first();
  const end = page.getByText(/reached the end of the list|mencapai akhir daftar|sudah sampai di akhir daftar/i).first();
  const cards = page.locator('[role="feed"] a[aria-label][href*="/maps/place/"]');
  const denied = page.getByText(/unusual traffic|not a robot|traffic yang tidak wajar|bukan robot|access denied/i).first();
  const empty = page.getByText(/no results found|tidak ada hasil|can't find/i).first();
  const challenge = page.locator('iframe[src*="recaptcha"], form[action*="sorry"]').first();
  try {
    await cards.first().or(denied).or(empty).or(challenge).first().waitFor({state:"visible",timeout:20000});
  } catch (cause) {
    if (!(cause instanceof errors.TimeoutError)) throw cause;
    if (accessBlocked() || await denied.isVisible() || await challenge.isVisible()) throw new AccessBlocked("Google membatasi akses.");
    if (!await cards.first().isVisible() && !await empty.isVisible()) {
      const detail = await feed.isVisible() ? "Panel hasil terlihat, tetapi kartu tempat tidak terbaca." : "Panel hasil tidak muncul.";
      throw new Error(`Google Maps belum menampilkan hasil yang bisa dibaca dalam 20 detik. ${detail}`, { cause });
    }
  }
  const rows = new Map<string, Business>();
  const deadline = Date.now() + 120_000;
  let idle = 0;
  while (true) {
    if (accessBlocked() || await denied.isVisible() || await challenge.isVisible()) throw new AccessBlocked("Google membatasi akses.");
    if (!rows.size && await empty.isVisible()) { onProgress({total:0,processed:0}); return { rows: [], stopReason: "empty" }; }
    const previousCount = rows.size;
    const read = await cards.evaluateAll((anchors: Element[]) => anchors.map(a => ({
      href: a.getAttribute("href"),
      name: a.getAttribute("aria-label")?.trim() ?? null,
      thumbnail: (a.closest("[role=article]")?.querySelector("img") as HTMLImageElement | null)?.src ?? null,
    })));
    const snapshot: Array<{href:string|null;name:string|null;thumbnail:string|null}> = Array.isArray(read) ? read : [];
    for (const { href, name, thumbnail } of snapshot) {
      if (!href || !name) continue;
      const link = new URL(href, "https://www.google.com");
      if (link.origin !== "https://www.google.com" || !link.pathname.startsWith("/maps/place/")) continue;
      const mapsUrl = link.origin + link.pathname;
      const { lat, lng } = parseMapsUrl(mapsUrl);
      const featureId = /!1s(0x[\da-f]+:0x[\da-f]+)(?:!|\/|$)/i.exec(link.pathname)?.[1];
      const fingerprint = createHash("sha256").update(mapsUrl.replace(/\/@[^/]+/, "")).digest("hex");
      const placeId = featureId ?? "maps:"+fingerprint;
      const identifier = link.searchParams.get("query_place_id") || /!1s(ChI[\w-]+)(?:!|$)/.exec(link.pathname)?.[1] || null;
      const businessData: BusinessData = { name, googleMapUrl: mapsUrl, placeId: identifier,
        latitude: lat, longitude: lng, thumbnail: thumbnail && /^https?:\/\//.test(thumbnail) ? thumbnail : null,
        category:null, address:null, city:null, province:null, country:null, phone:null, email:null, website:null,
        instagram:null, facebook:null, tiktok:null, whatsapp:null, rating:null, reviews:null, coverImage:null,
        openingHours:null, description:null };
      rows.set(placeId, { businessData, name, placeId, mapsUrl, lat, lng, category:null, address:null,
        city:null, phone:null, website:null, rating:null, reviewCount:null, source:"google_maps" });
    }
    onProgress({total:rows.size,processed:rows.size});
    const position = await feed.evaluate((panel: HTMLElement) => {
      const before = panel.scrollTop;
      panel.scrollTop += Math.max(1, Math.floor(panel.clientHeight * 0.8));
      return { moved: panel.scrollTop !== before, bottom: panel.scrollTop + panel.clientHeight >= panel.scrollHeight - 2 };
    }) as {moved:boolean;bottom:boolean};
    if (position.bottom && !position.moved && await end.isVisible()) return { rows: [...rows.values()], stopReason: "end" };
    idle = !position.moved && rows.size === previousCount ? idle + 1 : 0;
    if (idle >= 5 || Date.now() >= deadline) {
      if (!rows.size) throw new Error("Daftar hasil tidak dapat dibaca.");
      return {rows: [...rows.values()], stopReason: idle >= 5 ? "idle" : "timeout"};
    }
    await page.waitForTimeout(1500);
  }
}

export async function scrapeMaps(url: string, onProgress = (_progress: {total:number;processed:number}, _stage: "searching" | "detail") => {}) {
  let browser: import("playwright").Browser;
  const endpoint = process.env.LIGHTPANDA_CDP_URL ?? "ws://127.0.0.1:9222";
  try {
    browser = await chromium.connectOverCDP(endpoint, { timeout: 10000 });
  } catch (cause) {
    throw new Error("Koneksi CDP ke Lightpanda gagal. Periksa status Lightpanda dan konfigurasi hostname CDP.", { cause });
  }
  let page: Page | undefined;
  try {
    page = await browser.newPage({ serviceWorkers:"block" });
    let blocked = false;
    page.on("response", r => { if ([403,429].includes(r.status())) blocked = true; });
    await page.route("**/*", route => {
      const target = new URL(route.request().url());
      const allowed = target.protocol === "https:" && !target.port &&
        (target.hostname === "www.google.com" || target.hostname === "maps.googleapis.com" || target.hostname.endsWith(".gstatic.com"));
      if (target.hostname === "consent.google.com" || target.pathname.startsWith("/sorry/")) blocked = true;
      return allowed && !blocked ? route.continue() : route.abort();
    });
    try {
      await page.goto(url, {waitUntil:"domcontentloaded",timeout:30000});
      if (blocked) throw new AccessBlocked("Google membatasi akses.");
      const result = await readListings(page, () => blocked, progress => onProgress(progress, "searching"));
      onProgress({total:result.rows.length,processed:0}, "detail");
      let processed = 0;
      for (const row of result.rows) {
        if (blocked) throw new AccessBlocked("Google membatasi akses.");
        const data = row.businessData!;
        const response = await page.goto(data.googleMapUrl, {waitUntil:"domcontentloaded", timeout:30000});
        if (blocked || /\/(sorry|consent)\//.test(page.url()) ||
            await page.locator('iframe[src*="recaptcha"],form[action*="sorry"]').first().isVisible())
          throw new AccessBlocked("Google membatasi akses.");
        if (!response?.ok()) { processed++; onProgress({total:result.rows.length,processed}, "detail"); continue; }
        const panel = page.getByRole("main").filter({has:page.locator("h1")}).first();
        await panel.waitFor({state:"visible",timeout:10000}).catch(() => {});
        if (await page.getByText(/unusual traffic|not a robot|traffic yang tidak wajar|bukan robot|access denied/i).first().isVisible())
          throw new AccessBlocked("Google membatasi akses.");
        if (await panel.isVisible()) {
          // NOTE: fungsi ini dikirim ke browser via toString() oleh Playwright, jadi
          // tidak boleh berisi nested closure — helper bundler (__name, ...) tidak ada di page.
          const details = await panel.evaluate((el: Element) => {
            const out: Record<string, unknown> = {
              phone: null, email: null, rating: null, reviews: null, category: null, address: null,
              city: null, province: null, country: null, website: null, instagram: null, facebook: null,
              tiktok: null, whatsapp: null, description: null, openingHours: null, coverImage: null,
            };
            const phoneEl = el.querySelector('[data-item-id^="phone:tel:"]');
            const phoneLabel = (phoneEl?.getAttribute("aria-label") || phoneEl?.textContent || "").trim().replace(/^[^:]+:\s*/, "");
            const telHref = el.querySelector('a[href^="tel:"]')?.getAttribute("href") ?? "";
            out.phone = phoneLabel || telHref.slice(4) || null;
            const mailHref = el.querySelector('a[href^="mailto:"]')?.getAttribute("href") ?? "";
            out.email = mailHref.slice(7).split("?")[0] || null;
            const ratingLabel = el.querySelector('[role="img"][aria-label*="star" i], [role="img"][aria-label*="bintang" i]')?.getAttribute("aria-label") ?? "";
            const star = /(\d(?:[.,]\d+)?)\s*(?:stars?|bintang)/i.exec(ratingLabel);
            out.rating = star ? Number(star[1].replace(",", ".")) : null;
            const reviewLabel = el.querySelector('[aria-label*="reviews" i], [aria-label*="ulasan" i]')?.getAttribute("aria-label") || ratingLabel;
            const reviews = /([\d][\d.,\s]*)\s*(?:reviews?|ulasan)/i.exec(reviewLabel);
            out.reviews = reviews ? Number(reviews[1].replace(/\D/g, "")) : null;
            out.category = el.querySelector('button[jsaction*="category"], [itemprop="category"]')?.textContent?.trim() || null;
            const addrEl = el.querySelector('[data-item-id^="address"]');
            const addrLabel = (addrEl?.getAttribute("aria-label") || "").trim().replace(/^[^:]+:\s*/, "");
            out.address = addrLabel || addrEl?.textContent?.trim() || null;
            out.city = el.querySelector('[itemprop="addressLocality"]')?.textContent?.trim() || null;
            out.province = el.querySelector('[itemprop="addressRegion"]')?.textContent?.trim() || null;
            out.country = el.querySelector('[itemprop="addressCountry"]')?.textContent?.trim() || null;
            const webHref = (el.querySelector('a[data-item-id="authority"]') as HTMLAnchorElement | null)?.href ?? "";
            out.website = /^https?:\/\//.test(webHref) ? webHref : null;
            const hrefs = Array.from(el.querySelectorAll("a[href]"), a => (a as HTMLAnchorElement).href);
            out.instagram = hrefs.find(h => /^https?:\/\/([^/]*\.)?instagram\.com\//.test(h)) ?? null;
            out.facebook = hrefs.find(h => /^https?:\/\/([^/]*\.)?facebook\.com\//.test(h)) ?? null;
            out.tiktok = hrefs.find(h => /^https?:\/\/([^/]*\.)?tiktok\.com\//.test(h)) ?? null;
            out.whatsapp = hrefs.find(h => /^https?:\/\/(wa\.me|([^/]*\.)?whatsapp\.com)\//.test(h)) ?? null;
            out.description = el.querySelector('[itemprop="description"], [data-attrid="description"]')?.textContent?.trim() || null;
            const hours: Record<string, string> = {};
            for (const tr of Array.from(el.querySelectorAll("tr"))) {
              const cells = tr.querySelectorAll("td, th");
              const day = cells[0]?.textContent?.trim() ?? "";
              const value = cells[1]?.getAttribute("aria-label") || cells[1]?.textContent?.trim() || "";
              if (day && value && /^(senin|selasa|rabu|kamis|jumat|jum’at|sabtu|minggu|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.test(day)) hours[day] = value;
            }
            out.openingHours = Object.keys(hours).length ? hours : null;
            const img = el.querySelector('button[jsaction*="heroHeaderImage"] img, [itemprop="image"]') as HTMLImageElement | null;
            const src = img?.src ?? "";
            out.coverImage = /^https?:\/\//.test(src) ? src : null;
            return out;
          }) as Partial<BusinessData>;
          Object.assign(data, details);
          data.city = data.city ?? cityFromAddress(data.address);
          Object.assign(row, {phone:data.phone, rating:data.rating, reviewCount:data.reviews, category:data.category,
            address:data.address, city:data.city, website:data.website});
        }
        processed++;
        onProgress({total:result.rows.length,processed}, "detail");
        await page.waitForTimeout(1000);
      }
      if (blocked) throw new AccessBlocked("Google membatasi akses.");
      return result;
    } catch (error) {
      if (blocked) throw new AccessBlocked("Google membatasi akses.");
      throw error;
    }
  } finally {
    await page?.close().catch(() => {});
    await browser.close();
  }
}
