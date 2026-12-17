export function resolveSiteUrl(value: string | undefined): string | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(`MT_UI_SITE_URL no es una URL válida: ${raw}`);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(`MT_UI_SITE_URL debe usar http o https: ${raw}`);
  }
  return url.href.replace(/\/+$/, "");
}

export function getSiteUrl(): string | undefined {
  return resolveSiteUrl(process.env.MT_UI_SITE_URL);
}
