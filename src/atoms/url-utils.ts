export function parseUrl(raw: string, base?: string): URL | null {
  try {
    return new URL(raw, base);
  } catch {
    return null;
  }
}

export function isHttpLike(url: URL): boolean {
  return url.protocol === "http:" || url.protocol === "https:";
}

export function getHostname(rawUrl: string): string | null {
  const u = parseUrl(rawUrl);
  return u ? u.hostname.toLowerCase() : null;
}

const HREF_ATTRIBUTES = ["href", "_href", "data-href", "data-url"] as const;

export function resolveAnchorHref(
  anchor: HTMLAnchorElement,
  documentBase: string
): URL | null {
  for (const attr of HREF_ATTRIBUTES) {
    const raw = anchor.getAttribute(attr);
    if (!raw) continue;
    const trimmed = raw.trim();
    if (!trimmed) continue;
    if (trimmed.startsWith("#") || trimmed.startsWith("javascript:")) continue;
    const url = parseUrl(trimmed, documentBase);
    if (url) return url;
  }
  return null;
}
