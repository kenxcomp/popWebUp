import { isShiftLeftClick } from "../atoms/modifier-keys";
import { resolveAnchorHref, isHttpLike } from "../atoms/url-utils";

export interface InterceptorHooks {
  shouldIntercept: (url: URL) => boolean;
  onIntercept: (url: URL) => void;
  onSuppressedBlocked?: (url: URL) => void;
}

function findAnchor(target: EventTarget | null): HTMLAnchorElement | null {
  if (!(target instanceof Element)) return null;
  return target.closest("a");
}

export class LinkInterceptor {
  private readonly handler: (event: MouseEvent) => void;
  private attached = false;

  constructor(private readonly hooks: InterceptorHooks) {
    this.handler = (event) => this.onClick(event);
  }

  attach(): void {
    if (this.attached) return;
    document.addEventListener("click", this.handler, { capture: true });
    this.attached = true;
  }

  detach(): void {
    if (!this.attached) return;
    document.removeEventListener("click", this.handler, { capture: true });
    this.attached = false;
  }

  private onClick(event: MouseEvent): void {
    if (!isShiftLeftClick(event)) return;
    const anchor = findAnchor(event.target);
    if (!anchor) return;

    event.preventDefault();
    event.stopPropagation();
    event.stopImmediatePropagation();

    const url = resolveAnchorHref(anchor, document.baseURI);
    if (!url || !isHttpLike(url)) return;
    if (!this.hooks.shouldIntercept(url)) {
      this.hooks.onSuppressedBlocked?.(url);
      return;
    }
    this.hooks.onIntercept(url);
  }
}
