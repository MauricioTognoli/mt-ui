export const NEW_ITEM_WINDOW_DAYS = 30;

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseCatalogDate(value: string): number | null {
  const match = ISO_DATE.exec(value);
  if (!match) return null;
  const [, year, month, day] = match;
  const time = Date.UTC(Number(year), Number(month) - 1, Number(day));
  const date = new Date(time);
  if (
    date.getUTCFullYear() !== Number(year) ||
    date.getUTCMonth() !== Number(month) - 1 ||
    date.getUTCDate() !== Number(day)
  ) {
    return null;
  }
  return time;
}

export function isNewItem(
  publishedAt: string | undefined,
  referenceDate: Date,
  windowDays: number = NEW_ITEM_WINDOW_DAYS,
): boolean {
  if (!publishedAt) return false;
  const published = parseCatalogDate(publishedAt);
  if (published === null) return false;
  const reference = Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
  );
  const age = (reference - published) / DAY_MS;
  return age >= 0 && age < windowDays;
}
