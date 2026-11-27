// Local calendar days as "YYYY-MM-DD" keys, so days follow the player's own midnight.
// Arithmetic on keys is done in UTC, so DST shifts never produce 23- or 25-hour "days".

export const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function toDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function keyToUtc(key) {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(key, n) {
  return new Date(keyToUtc(key) + n * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(fromKey, toKey) {
  return Math.round((keyToUtc(toKey) - keyToUtc(fromKey)) / 86_400_000);
}

// 0 = Monday … 6 = Sunday.
export const weekdayOf = key => (new Date(keyToUtc(key)).getUTCDay() + 6) % 7;
