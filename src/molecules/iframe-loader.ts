export interface IframeLoadHooks {
  onLoaded: () => void;
  onTimeout: () => void;
  onUrlChange: (newUrl: string) => void;
}

export interface IframeLoaderOptions {
  timeoutMs?: number;
}

export class IframeLoader {
  private iframe: HTMLIFrameElement | null = null;
  private timeoutId: number | null = null;
  private loaded = false;

  constructor(private readonly options: IframeLoaderOptions = {}) {}

  mount(parent: HTMLElement, url: string, hooks: IframeLoadHooks): void {
    this.dispose();
    const frame = document.createElement("iframe");
    frame.className = "popwebup-frame";
    frame.referrerPolicy = "no-referrer-when-downgrade";
    frame.setAttribute("allow", "clipboard-read; clipboard-write; fullscreen");
    frame.setAttribute(
      "sandbox",
      [
        "allow-forms",
        "allow-scripts",
        "allow-same-origin",
        "allow-popups",
        "allow-popups-to-escape-sandbox",
        "allow-downloads",
        "allow-modals",
        "allow-storage-access-by-user-activation",
        "allow-presentation",
        "allow-pointer-lock",
        "allow-orientation-lock"
      ].join(" ")
    );
    frame.src = url;

    const timeoutMs = this.options.timeoutMs ?? 9000;
    this.timeoutId = window.setTimeout(() => {
      if (!this.loaded) hooks.onTimeout();
    }, timeoutMs);

    frame.addEventListener("load", () => {
      this.loaded = true;
      if (this.timeoutId !== null) {
        clearTimeout(this.timeoutId);
        this.timeoutId = null;
      }
      hooks.onLoaded();
      try {
        const doc = frame.contentDocument;
        if (doc) {
          const newUrl = doc.location.href;
          if (newUrl && newUrl !== url) hooks.onUrlChange(newUrl);
        }
      } catch {
        /* cross-origin: cannot observe URL changes */
      }
    });

    parent.appendChild(frame);
    this.iframe = frame;
  }

  dispose(): void {
    if (this.timeoutId !== null) {
      clearTimeout(this.timeoutId);
      this.timeoutId = null;
    }
    if (this.iframe && this.iframe.parentNode) {
      this.iframe.parentNode.removeChild(this.iframe);
    }
    this.iframe = null;
    this.loaded = false;
  }
}
