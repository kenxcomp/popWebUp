# popWebUp — Project CLAUDE.md

This file documents the project for future AI-assisted edits. Read it before making structural changes.

## What this is

A Chromium **Manifest V3** extension. It intercepts **Shift + Left-Click** on `<a>` links and renders the link target as a centered overlay (Shadow DOM iframe with blurred backdrop) instead of navigating away.

User-facing docs are in `README.md` (English) and `README_CN.md` (Chinese). Keep both in sync.

## Tooling

- **Runtime**: bun (use `bun`, never `npm`/`yarn`/`npx`/`node`)
- **Build**: Vite 6 + `@crxjs/vite-plugin` 2.x → `dist/`
- **Language**: TypeScript (strict, `noUncheckedIndexedAccess: true`)
- **Browser target**: Chromium 120+ (Manifest V3 + dynamic `declarativeNetRequest`)

Common commands:

```bash
bun install
bun run build       # → dist/  (load this in chrome://extensions)
bun run typecheck
bun run dev         # HMR (still need to reload the unpacked extension on MV3 changes)
```

## Architecture (atomic, strictly one-way)

```
L1 entry      → L2 coordinator → L3 molecules → L4 atoms
src/entry/    → src/coordinator/ → src/molecules/ → src/atoms/
```

Hard rules:

1. **L1 (entry)** — sole external entry points. `background.ts` (service worker), `content.ts` (content script), `options/options.html|ts` (options page). No business logic; only orchestration of L2.
2. **L2 (coordinator)** — orchestrates L3 molecules. Encapsulates external Chrome APIs (`declarativeNetRequest`, `chrome.runtime` messaging, settings sync). May depend on L3 and L4 only — never on L1.
3. **L3 (molecules)** — single business units. **Molecules MUST NOT depend on each other.** Each composes L4 atoms only.
4. **L4 (atoms)** — pure, stateless, single-responsibility utilities. Each file ≤ 80 lines of logic. **Atoms MUST NOT depend on each other.**

When adding a feature, find the right layer first. New utility shared by 2+ molecules → atom. New business unit → molecule. New cross-cutting orchestration → coordinator. New entry point (e.g. popup, devtools page) → entry.

## File map

| File | Layer | Purpose |
|---|---|---|
| `manifest.config.ts` | — | crxjs manifest declaration. Permissions: `storage`, `declarativeNetRequest`, `tabs`. Hosts: `<all_urls>`. |
| `vite.config.ts` | — | crxjs plugin wiring. |
| `src/entry/background.ts` | L1 | SW; bootstraps default settings + DNR rule, listens to settings change to toggle DNR rule, handles `open-in-new-tab` messages, opens options on action click. |
| `src/entry/content.ts` | L1 | Skips system pages and sub-frames, then wires `SettingsCoordinator` → `OverlayCoordinator`. |
| `src/options/options.{html,ts,css}` | L1 | Options page entry. |
| `src/coordinator/overlay-coordinator.ts` | L2 | Owns the lifecycle: link intercept → renderer.open → iframe-loader.mount → close paths. |
| `src/coordinator/header-rule-manager.ts` | L2 | `declarativeNetRequest.updateDynamicRules` to add/remove the `x-frame-options` + CSP strip rule (id=1, condition: `sub_frame`). |
| `src/coordinator/message-bus.ts` | L2 | Typed `chrome.runtime` send + `onMessage` registration. |
| `src/coordinator/settings-coordinator.ts` | L2 | In-memory cache of settings + `onChange` fan-out. |
| `src/molecules/link-interceptor.ts` | L3 | Capture-phase `click` listener, judges shift+left+`a[href]`, calls `preventDefault`/`stopImmediatePropagation`, fires hook. |
| `src/molecules/overlay-renderer.ts` | L3 | Mounts a Shadow DOM host (`#popwebup-root`, z-index 2147483647), injects `overlay.css` (via `?raw` import), renders backdrop + card + toolbar + frame-wrap. Owns close interactions (backdrop click + Esc + ×). |
| `src/molecules/iframe-loader.ts` | L3 | Creates `<iframe>` with 5s timeout. `onload` → success; timeout → fallback hook. Tries to read `contentDocument.location.href` on load to update toolbar URL (cross-origin throws → ignored). |
| `src/molecules/link-prefetcher.ts` | L3 | Hover-debounced (80ms) `<link rel="prefetch">` injection to warm HTTP cache. Trigger mode: `hover` (any hover) or `shift-hover` (only when Shift is held). Caps at 32 active prefetches with FIFO eviction; dedups by URL. |
| `src/molecules/settings-store.ts` | L3 | `chrome.storage.sync` wrapper + `onChanged` subscription. Storage key: `popwebup_settings`. |
| `src/molecules/options-ui.ts` | L3 | Renders the options page DOM and binds save handler. |
| `src/atoms/modifier-keys.ts` | L4 | `isShiftLeftClick` — exact predicate (button=0, shiftKey, no Cmd/Ctrl/Alt). |
| `src/atoms/url-utils.ts` | L4 | `parseUrl`, `isHttpLike`, `resolveAnchorHref` (filters `#`, `javascript:`). |
| `src/atoms/system-page-checker.ts` | L4 | Set of skip protocols + `.pdf` heuristic. |
| `src/atoms/domain-matcher.ts` | L4 | `isHostBlocked(host, patterns)` — exact + suffix match (`.example.com`). |
| `src/atoms/dom-utils.ts` | L4 | `createShadowHost`, `injectStyle`, `el<K>`. |
| `src/styles/overlay.css` | — | Injected into Shadow DOM via Vite `?raw` import. |
| `src/vite-env.d.ts` | — | Vite client types + `*.css?raw` module declaration. |

## Key technical decisions

- **Shadow DOM** for the overlay — necessary to isolate from host page CSS. The host element uses `all: initial` and a maximum z-index. Pointer events are off on the host but on for the inner backdrop, so clicks pass through when no overlay is open.
- **Capture-phase click listener** — many sites call `stopPropagation()` on their own click handlers, so we must intercept in the capture phase before they see it.
- **Dynamic DNR rule (id=1)** instead of static `rule_resources` — lets us tie the rule's existence to `settings.enabled`. Removes `x-frame-options`, `content-security-policy`, and `content-security-policy-report-only` on `sub_frame` responses only.
- **9-second iframe timeout** — Chrome's iframe `onerror` does not fire reliably for X-Frame-Options blocks; even after stripping headers, edge cases (network errors, super-strict CSP that survives) need a fallback. We race `onload` with a 9s timer and `chrome.tabs.create` on timeout. Tuned up from 5s to be friendlier to slow networks.
- **CSS in Shadow DOM via `?raw` import** — Vite inlines the CSS as a string, so no extra `web_accessible_resources` declaration is needed.
- **Settings storage** — `chrome.storage.sync` (small payload, syncs across user's signed-in browsers). Schema: `{ enabled, blocklist, prefetchMode }`.
- **Hover prefetch** — `LinkPrefetcher` injects `<link rel="prefetch">` after 80ms hover dwell to warm the HTTP cache. The iframe load on shift+click then reads from cache, so the overlay opens instantly. Three modes via `prefetchMode`: `hover` (default), `shift-hover` (only when Shift held — saves bandwidth), `off`.
- **Sub-frame guard** in `content.ts` (`window.top !== window`) — content script runs in iframes too by default; we only want the top frame to install the interceptor.

## When extending

- **Adding a new option** (e.g. blur strength): add the field to `PopWebUpSettings` in `settings-store.ts` (with default), expose in `options-ui.ts`, read it in the coordinator/molecule that needs it. Don't bypass `SettingsCoordinator`.
- **Adding a new trigger key**: extend `modifier-keys.ts` (atom) and let the link-interceptor accept a predicate from the coordinator.
- **Adding stacked overlays**: this requires `OverlayRenderer` to maintain a stack rather than a single host. That's a substantial change — design it explicitly first.
- **Adding telemetry / analytics**: do not add. This is a privacy-respecting tool; no network calls beyond the iframe target.

## Verification

After `bun run build` and reload in `chrome://extensions`, walk through the list in `/Users/kennethx/.claude/plans/chrome-little-arc-shift-tab-overlay-velvety-anchor.md` (Verification section). Critical cases: Google/GitHub iframe loads, regular click is untouched, Cmd+click is untouched, Esc closes, blocklist hides trigger.
