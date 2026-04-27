const SYSTEM_PROTOCOLS = new Set([
  "chrome:",
  "chrome-extension:",
  "edge:",
  "brave:",
  "about:",
  "view-source:",
  "data:",
  "blob:",
  "file:"
]);

export function isSystemPageUrl(url: URL): boolean {
  if (SYSTEM_PROTOCOLS.has(url.protocol)) return true;
  if (url.protocol === "https:" && url.pathname.toLowerCase().endsWith(".pdf")) {
    return true;
  }
  return false;
}

export function isSystemPageLocation(location: Location): boolean {
  const u = new URL(location.href);
  return isSystemPageUrl(u);
}
