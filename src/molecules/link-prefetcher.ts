import { resolveAnchorHref, isHttpLike } from "../atoms/url-utils";

export type PrefetchTrigger = "hover" | "shift-hover";

export interface PrefetchHooks {
  shouldPrefetch: (url: URL) => boolean;
}

export interface PrefetcherOptions {
  hoverDelayMs?: number;
  maxCachedPrefetches?: number;
  trigger?: PrefetchTrigger;
}

export class LinkPrefetcher {
  private prefetched = new Map<string, HTMLLinkElement>();
  private pending = new Map<string, number>();
  private mouseOverHandler: (e: MouseEvent) => void;
  private attached = false;
  private trigger: PrefetchTrigger;
  private readonly hoverDelayMs: number;
  private readonly maxCachedPrefetches: number;

  constructor(
    private readonly hooks: PrefetchHooks,
    options: PrefetcherOptions = {}
  ) {
    this.hoverDelayMs = options.hoverDelayMs ?? 80;
    this.maxCachedPrefetches = options.maxCachedPrefetches ?? 32;
    this.trigger = options.trigger ?? "hover";
    this.mouseOverHandler = (e) => this.onMouseOver(e);
  }

  setTrigger(trigger: PrefetchTrigger): void {
    this.trigger = trigger;
  }

  attach(): void {
    if (this.attached) return;
    document.addEventListener("mouseover", this.mouseOverHandler, {
      capture: true,
      passive: true
    });
    this.attached = true;
  }

  detach(): void {
    if (!this.attached) return;
    document.removeEventListener("mouseover", this.mouseOverHandler, {
      capture: true
    });
    for (const id of this.pending.values()) clearTimeout(id);
    this.pending.clear();
    for (const link of this.prefetched.values()) link.remove();
    this.prefetched.clear();
    this.attached = false;
  }

  private onMouseOver(e: MouseEvent): void {
    if (this.trigger === "shift-hover" && !e.shiftKey) return;
    const target = e.target;
    if (!(target instanceof Element)) return;
    const anchor = target.closest("a") as HTMLAnchorElement | null;
    if (!anchor) return;
    const url = resolveAnchorHref(anchor, document.baseURI);
    if (!url || !isHttpLike(url)) return;
    const href = url.href;
    if (this.prefetched.has(href) || this.pending.has(href)) return;
    if (!this.hooks.shouldPrefetch(url)) return;
    const id = window.setTimeout(() => {
      this.pending.delete(href);
      this.injectPrefetch(href);
    }, this.hoverDelayMs);
    this.pending.set(href, id);
  }

  private injectPrefetch(href: string): void {
    if (this.prefetched.has(href)) return;
    while (this.prefetched.size >= this.maxCachedPrefetches) {
      const oldest = this.prefetched.keys().next().value;
      if (oldest === undefined) break;
      this.prefetched.get(oldest)?.remove();
      this.prefetched.delete(oldest);
    }
    const link = document.createElement("link");
    link.rel = "prefetch";
    link.href = href;
    link.dataset.popwebupPrefetch = "1";
    document.head.appendChild(link);
    this.prefetched.set(href, link);
  }
}
