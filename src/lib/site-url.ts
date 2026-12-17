type Environment = Record<string, string | undefined>;

function publicUrl(name: string, value?: string): URL | undefined {
  const raw = value?.trim();
  if (!raw) return undefined;
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Error(name + " debe ser una URL absoluta");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password ||
      /[?#]/.test(url.href) || !/^\/[\w./~-]*$/.test(url.pathname)) {
    throw new Error(name + " requiere HTTP(S), sin credenciales, parámetros ni fragmentos y con una ruta simple");
  }
  return url;
}

export function resolveSiteUrl(value?: string): string | undefined {
  const url = publicUrl("MT_UI_SITE_URL", value);
  if (url && url.pathname !== "/") throw new Error("MT_UI_SITE_URL debe ser un origen sin subruta");
  return url?.origin;
}

export function getSiteUrl(env: Environment = process.env) {
  return resolveSiteUrl(env.MT_UI_SITE_URL);
}

export function getRegistryUrl(env: Environment = process.env) {
  const registry = publicUrl("MT_UI_REGISTRY_URL", env.MT_UI_REGISTRY_URL);
  if (registry) return registry.href.replace(/\/+$/, "");
  const origin = getSiteUrl(env);
  return origin ? origin + "/r" : undefined;
}

export function canIndex(env: Environment = process.env) {
  const site = getSiteUrl(env);
  return !!site && site.startsWith("https://") &&
    !["localhost", "127.0.0.1", "[::1]"].includes(new URL(site).hostname) &&
    (!env.VERCEL_ENV || env.VERCEL_ENV === "production") && env.MT_UI_DRAFTS !== "1";
}
