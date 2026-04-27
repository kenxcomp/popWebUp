import { LinkInterceptor } from "../molecules/link-interceptor";
import { OverlayRenderer } from "../molecules/overlay-renderer";
import { IframeLoader } from "../molecules/iframe-loader";
import { LinkPrefetcher } from "../molecules/link-prefetcher";
import { sendMessage } from "./message-bus";
import type { SettingsCoordinator } from "./settings-coordinator";
import type { PrefetchMode } from "../molecules/settings-store";

export class OverlayCoordinator {
  private readonly interceptor: LinkInterceptor;
  private readonly renderer: OverlayRenderer;
  private readonly prefetcher: LinkPrefetcher;
  private loader: IframeLoader | null = null;

  constructor(private readonly settings: SettingsCoordinator) {
    this.interceptor = new LinkInterceptor({
      shouldIntercept: (url) => this.shouldIntercept(url),
      onIntercept: (url) => this.openOverlay(url.href),
      onSuppressedBlocked: (url) => this.openInNewTab(url.href)
    });
    this.renderer = new OverlayRenderer({
      onClose: () => this.closeOverlay(),
      onOpenInNewTab: (url) => this.openInNewTab(url)
    });
    this.prefetcher = new LinkPrefetcher(
      { shouldPrefetch: (url) => this.shouldIntercept(url) },
      { trigger: settings.getPrefetchMode() === "shift-hover" ? "shift-hover" : "hover" }
    );
  }

  start(): void {
    if (!this.settings.isEnabled()) return;
    this.interceptor.attach();
    this.applyPrefetchMode(this.settings.getPrefetchMode());
    this.settings.onChange((s) => {
      if (s.enabled) {
        this.interceptor.attach();
        this.applyPrefetchMode(s.prefetchMode);
      } else {
        this.interceptor.detach();
        this.prefetcher.detach();
        if (this.renderer.isOpen()) this.closeOverlay();
      }
    });
  }

  private applyPrefetchMode(mode: PrefetchMode): void {
    if (mode === "off") {
      this.prefetcher.detach();
      return;
    }
    this.prefetcher.setTrigger(mode);
    this.prefetcher.attach();
  }

  private shouldIntercept(url: URL): boolean {
    if (!this.settings.isEnabled()) return false;
    if (this.settings.isHostBlocked(url.hostname)) return false;
    return true;
  }

  private openOverlay(url: string): void {
    const handles = this.renderer.open(url);
    this.loader = new IframeLoader({ timeoutMs: 9000 });
    this.loader.mount(handles.frameWrap, url, {
      onLoaded: () => this.renderer.hideLoading(),
      onTimeout: () => {
        this.renderer.showError(
          "It might block embedding. Opened in a new tab — close this overlay to continue."
        );
        this.openInBackgroundTab(url);
      },
      onUrlChange: (newUrl) => this.renderer.setUrl(newUrl)
    });
  }

  private closeOverlay(): void {
    this.loader?.dispose();
    this.loader = null;
    this.renderer.destroy();
  }

  private openInNewTab(url: string): void {
    void sendMessage({ type: "open-in-new-tab", url });
    this.closeOverlay();
  }

  private openInBackgroundTab(url: string): void {
    void sendMessage({ type: "open-in-new-tab", url });
  }
}
