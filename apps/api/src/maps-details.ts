import type { BusinessData } from "@gmaps/providers";

// Executed in the browser, scoped to the place panel to exclude other listings.
export function detailFields(panel: Element) {
  const text = (selector: string) => panel.querySelector(selector)?.textContent?.trim() || null;
  const label = (selector: string) => panel.querySelector(selector)?.getAttribute("aria-label")?.trim() || null;
  const item = (id: string) => {
    const selector = `[data-item-id^="${id}"]`;
    return label(selector)?.replace(/^[^:]+:\s*/, "") || text(selector);
  };
  const webUrl = (value: string | null) => {
    if (!value) return null;
    try {
      const url = new URL(value);
      return ["http:", "https:"].includes(url.protocol) ? url : null;
    } catch { return null; }
  };
  const links = Array.from(panel.querySelectorAll<HTMLAnchorElement>("a[href]"));
  const social = (...domains: string[]) => {
    for (const a of links) {
      const url = webUrl(a.href);
      if (url && domains.some(d => url.hostname === d || url.hostname.endsWith("."+d))) return url.href;
    }
    return null;
  };
  const ratingLabel = label('[role="img"][aria-label*="star" i], [role="img"][aria-label*="bintang" i]');
  const rating = ratingLabel?.match(/(\d(?:[.,]\d+)?)\s*(?:stars?|bintang)/i);
  const reviewLabel = label('[aria-label*="reviews" i], [aria-label*="ulasan" i]') || ratingLabel;
  const reviews = reviewLabel?.match(/([\d][\d.,\s]*)\s*(?:reviews?|ulasan)/i);
  const openingHours: Record<string,string> = {};
  for (const tr of panel.querySelectorAll("tr")) {
    const cells = tr.querySelectorAll("td, th");
    const day = cells[0]?.textContent?.trim();
    const hours = cells[1]?.getAttribute("aria-label") || cells[1]?.textContent?.trim();
    if (day && /^(senin|selasa|rabu|kamis|jumat|jum’at|sabtu|minggu|monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.test(day) && hours)
      openingHours[day] = hours;
  }
  const email = links.find(a => a.protocol === "mailto:")?.href.slice(7).split("?")[0];
  return {
    phone: item("phone:tel:") || links.find(a => a.protocol === "tel:")?.href.slice(4) || null,
    email: email || null, rating: rating ? Number(rating[1].replace(",",".")) : null,
    reviews: reviews ? Number(reviews[1].replace(/\D/g,"")) : null,
    category: text('button[jsaction*="category"], [itemprop="category"]'),
    address: item("address"), city: text('[itemprop="addressLocality"]'),
    province: text('[itemprop="addressRegion"]'), country: text('[itemprop="addressCountry"]'),
    website: webUrl(panel.querySelector<HTMLAnchorElement>('a[data-item-id="authority"]')?.href ?? null)?.href ?? null,
    instagram: social("instagram.com"), facebook: social("facebook.com"), tiktok: social("tiktok.com"),
    whatsapp: social("wa.me","whatsapp.com"), description: text('[itemprop="description"], [data-attrid="description"]'),
    openingHours: Object.keys(openingHours).length ? openingHours : null,
    coverImage: webUrl(panel.querySelector<HTMLImageElement>('button[jsaction*="heroHeaderImage"] img, [itemprop="image"]')?.src ?? null)?.href ?? null,
  } satisfies Partial<BusinessData>;
}
