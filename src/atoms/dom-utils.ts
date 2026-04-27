export function createShadowHost(id: string): {
  host: HTMLElement;
  root: ShadowRoot;
} {
  const host = document.createElement("div");
  host.id = id;
  host.dataset.popwebup = "host";
  host.style.cssText =
    "all: initial; position: fixed; inset: 0; z-index: 2147483647; pointer-events: none;";
  const root = host.attachShadow({ mode: "open" });
  return { host, root };
}

export function injectStyle(root: ShadowRoot | Document, css: string): HTMLStyleElement {
  const style = document.createElement("style");
  style.textContent = css;
  if (root instanceof ShadowRoot) {
    root.appendChild(style);
  } else {
    root.head.appendChild(style);
  }
  return style;
}

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  options?: { className?: string; text?: string; attrs?: Record<string, string> }
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (options?.className) node.className = options.className;
  if (options?.text !== undefined) node.textContent = options.text;
  if (options?.attrs) {
    for (const [k, v] of Object.entries(options.attrs)) {
      node.setAttribute(k, v);
    }
  }
  return node;
}
