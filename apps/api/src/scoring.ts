interface Scorable {
  phone: string | null;
  website: string | null;
  rating: number | null;
  reviewCount: number | null;
}

/** Lead score 0–100 from contact completeness + reputation. Rules in README. */
export function scoreBusiness(b: Scorable): number {
  let s = 0;
  if (b.phone) s += 30;
  if (b.website) s += 20;
  if (b.rating != null) s += b.rating >= 4.5 ? 20 : b.rating >= 4 ? 10 : b.rating >= 3 ? 5 : 0;
  if (b.reviewCount != null) s += b.reviewCount >= 100 ? 15 : b.reviewCount >= 10 ? 5 : 0;
  return Math.min(100, s);
}
