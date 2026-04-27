export function normalizePattern(raw: string): string {
  return raw.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
}

export function isHostBlocked(host: string, patterns: readonly string[]): boolean {
  const target = host.toLowerCase();
  for (const p of patterns) {
    const pattern = normalizePattern(p);
    if (!pattern) continue;
    if (pattern === target) return true;
    if (target.endsWith("." + pattern)) return true;
  }
  return false;
}
