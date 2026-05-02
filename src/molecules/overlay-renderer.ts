import { createShadowHost, injectStyle, el } from "../atoms/dom-utils";
import overlayCss from "../styles/overlay.css?raw";

const LOCK_SVG =
  '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M8 1.5a3 3 0 0 0-3 3V7H4.5A1.5 1.5 0 0 0 3 8.5v5A1.5 1.5 0 0 0 4.5 15h7a1.5 1.5 0 0 0 1.5-1.5v-5A1.5 1.5 0 0 0 11.5 7H11V4.5a3 3 0 0 0-3-3Zm-2 5.5V4.5a2 2 0 1 1 4 0V7H6Z"/></svg>';
const GLOBE_SVG =
  '<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path fill="currentColor" d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm5.917 6H11.9a13.6 13.6 0 0 0-1.06-4.32A6.01 6.01 0 0 1 13.917 7ZM8 2c.86 0 1.97 1.86 2.43 5H5.57C6.03 3.86 7.14 2 8 2ZM5.16 2.68A13.6 13.6 0 0 0 4.1 7H2.083A6.01 6.01 0 0 1 5.16 2.68ZM2.083 9H4.1c.13 1.55.5 3.04 1.06 4.32A6.01 6.01 0 0 1 2.083 9ZM8 14c-.86 0-1.97-1.86-2.43-5h4.86C9.97 12.14 8.86 14 8 14Zm2.84-.68A13.6 13.6 0 0 0 11.9 9h2.017a6.01 6.01 0 0 1-3.077 4.32Z"/></svg>';
const ARROW_SVG =
  '<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path fill="currentColor" d="M5.5 3.75A.75.75 0 0 1 6.25 3h6a.75.75 0 0 1 .75.75v6a.75.75 0 0 1-1.5 0V5.56l-6.97 6.97a.75.75 0 1 1-1.06-1.06l6.97-6.97H6.25a.75.75 0 0 1-.75-.75Z"/></svg>';
const CLOSE_SVG =
  '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path fill="currentColor" d="M4.22 4.22a.75.75 0 0 1 1.06 0L8 6.94l2.72-2.72a.75.75 0 1 1 1.06 1.06L9.06 8l2.72 2.72a.75.75 0 1 1-1.06 1.06L8 9.06l-2.72 2.72a.75.75 0 0 1-1.06-1.06L6.94 8 4.22 5.28a.75.75 0 0 1 0-1.06Z"/></svg>';

function isHttps(url: string): boolean {
  return url.startsWith("https://");
}

function stripScheme(url: string): string {
  return url.replace(/^https?:\/\//, "");
}

export interface OverlayCallbacks {
  onClose: () => void;
  onOpenInNewTab: (url: string) => void;
}

export interface OverlayHandles {
  toolbarUrl: HTMLElement;
  frameWrap: HTMLElement;
  loadingEl: HTMLElement;
  errorEl: HTMLElement;
  errorDetail: HTMLElement;
  progressEl: HTMLElement;
}

export class OverlayRenderer {
  private host: HTMLElement | null = null;
  private handles: OverlayHandles | null = null;
  private currentUrl = "";
  private keydownHandler: ((e: KeyboardEvent) => void) | null = null;

  constructor(private readonly callbacks: OverlayCallbacks) {}

  isOpen(): boolean {
    return this.host !== null;
  }

  open(url: string): OverlayHandles {
    if (this.host) {
      this.destroy();
    }
    this.currentUrl = url;
    const { host, root } = createShadowHost("popwebup-root");
    this.host = host;
    injectStyle(root, overlayCss);

    const backdrop = el("div", { className: "popwebup-backdrop" });
    backdrop.dataset.state = "closed";

    const card = el("div", { className: "popwebup-card" });

    const toolbar = el("div", { className: "popwebup-toolbar" });

    const urlPill = el("div", { className: "popwebup-url-pill" });
    const protoIcon = el("span", { className: "popwebup-proto-icon" });
    protoIcon.innerHTML = isHttps(url) ? LOCK_SVG : GLOBE_SVG;
    const urlEl = el("div", { className: "popwebup-url", text: stripScheme(url) });
    urlEl.title = url;
    urlPill.append(protoIcon, urlEl);

    const newTabBtn = el("button", {
      className: "popwebup-btn popwebup-btn-primary",
      attrs: { type: "button", title: "Open in a new tab" }
    });
    newTabBtn.innerHTML = `${ARROW_SVG}<span>New tab</span>`;

    const closeBtn = el("button", {
      className: "popwebup-btn popwebup-btn-close",
      attrs: { type: "button", title: "Close (Esc)", "aria-label": "Close" }
    });
    closeBtn.innerHTML = CLOSE_SVG;

    toolbar.append(urlPill, newTabBtn, closeBtn);

    const progressEl = el("div", { className: "popwebup-progress" });
    const progressBar = el("div", { className: "popwebup-progress-bar" });
    progressEl.appendChild(progressBar);

    const frameWrap = el("div", { className: "popwebup-frame-wrap" });
    const loadingEl = el("div", { className: "popwebup-loading", text: "Loading…" });
    const errorEl = el("div", { className: "popwebup-error" });
    errorEl.hidden = true;
    const errorTitle = el("div", {
      className: "popwebup-error-title",
      text: "This page cannot be embedded"
    });
    const errorDetail = el("div", {
      className: "popwebup-error-detail",
      text: "It has been opened in a new tab instead."
    });
    errorEl.append(errorTitle, errorDetail);
    frameWrap.append(loadingEl, errorEl);

    card.append(toolbar, progressEl, frameWrap);
    backdrop.append(card);
    root.appendChild(backdrop);
    document.documentElement.appendChild(host);

    this.host.style.pointerEvents = "auto";

    backdrop.addEventListener("click", (e) => {
      if (e.target === backdrop) this.callbacks.onClose();
    });
    closeBtn.addEventListener("click", () => this.callbacks.onClose());
    newTabBtn.addEventListener("click", () =>
      this.callbacks.onOpenInNewTab(this.currentUrl)
    );

    this.keydownHandler = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        this.callbacks.onClose();
      }
    };
    document.addEventListener("keydown", this.keydownHandler, { capture: true });

    requestAnimationFrame(() => {
      backdrop.dataset.state = "open";
    });

    this.handles = {
      toolbarUrl: urlEl,
      frameWrap,
      loadingEl,
      errorEl,
      errorDetail,
      progressEl
    };
    return this.handles;
  }

  setUrl(url: string): void {
    this.currentUrl = url;
    if (this.handles) {
      this.handles.toolbarUrl.textContent = stripScheme(url);
      this.handles.toolbarUrl.title = url;
      const proto = this.handles.toolbarUrl.parentElement?.querySelector(
        ".popwebup-proto-icon"
      );
      if (proto) proto.innerHTML = isHttps(url) ? LOCK_SVG : GLOBE_SVG;
    }
  }

  showError(detail?: string): void {
    if (!this.handles) return;
    this.handles.loadingEl.hidden = true;
    this.handles.errorEl.hidden = false;
    this.handles.progressEl.dataset.state = "done";
    if (detail) this.handles.errorDetail.textContent = detail;
  }

  hideLoading(): void {
    if (!this.handles) return;
    this.handles.loadingEl.hidden = true;
    this.handles.progressEl.dataset.state = "done";
  }

  destroy(): void {
    if (this.keydownHandler) {
      document.removeEventListener("keydown", this.keydownHandler, { capture: true });
      this.keydownHandler = null;
    }
    if (this.host && this.host.parentNode) {
      this.host.parentNode.removeChild(this.host);
    }
    this.host = null;
    this.handles = null;
    this.currentUrl = "";
  }
}
