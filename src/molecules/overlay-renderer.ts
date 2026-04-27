import { createShadowHost, injectStyle, el } from "../atoms/dom-utils";
import overlayCss from "../styles/overlay.css?raw";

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
    const urlEl = el("div", { className: "popwebup-url", text: url });
    const newTabBtn = el("button", {
      className: "popwebup-btn",
      text: "New tab",
      attrs: { type: "button", title: "Open in a new tab" }
    });
    const closeBtn = el("button", {
      className: "popwebup-btn popwebup-btn-icon",
      text: "×",
      attrs: { type: "button", title: "Close (Esc)", "aria-label": "Close" }
    });
    toolbar.append(urlEl, newTabBtn, closeBtn);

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
    if (this.handles) this.handles.toolbarUrl.textContent = url;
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
