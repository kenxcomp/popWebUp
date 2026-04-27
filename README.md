# popWebUp

A Chromium MV3 extension that brings **Little Arc**-style link previews to any browser. Hold **Shift** and click any link to open it as a centered overlay over the current tab — with a Gaussian-blurred backdrop. Click outside, hit **Esc**, or press the close button to dismiss.

> No new tab. No window jump. Just a quick peek and you're back where you were.

## Features

- **Shift + Left Click** any `<a>` link → preview as overlay (Cmd/Ctrl + Click and middle-click keep their native "open in new tab" behavior)
- **Centered card** at 85% × 88% of viewport, 16px rounded corners, with translucent backdrop and 12px Gaussian blur
- **Toolbar** shows the URL and offers a one-click "Open in new tab" escape hatch
- **Multi-close**: click the backdrop, press `Esc`, or click `×`
- **Hover prefetch**: while you hover a link, popWebUp warms the HTTP cache with `<link rel="prefetch">` so the overlay opens instantly when you Shift+click. Three modes: always-on, only-when-Shift-held, off
- **Smart fallback**: pages that block iframe embedding via strong CSP automatically open in a new tab after a 5s timeout
- **Iframe-friendly**: a single `declarativeNetRequest` rule strips `X-Frame-Options` and `Content-Security-Policy: frame-ancestors` from sub-frame responses, so most sites (Google, GitHub, X/Twitter, …) embed cleanly
- **Settings page**: enable/disable + per-domain blocklist
- **Auto-skip** for `chrome://`, `chrome-extension://`, `file://`, `about:`, `view-source:`, and PDF pages

## Install (developer mode)

```bash
bun install
bun run build
```

Then in Chrome / Edge / Brave / Arc / any Chromium 120+ browser:

1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `dist/` folder produced by `bun run build`

## Usage

- Visit any webpage with links (e.g. https://news.ycombinator.com)
- **Shift + click** any link → it opens as an overlay
- Click the blurred backdrop, press **Esc**, or click `×` to close
- Click **New tab** in the toolbar to promote the preview to a real tab

## Settings

Click the popWebUp toolbar icon (or visit the extension's options page) to configure:

- **Enable popWebUp** — master switch (also disables the iframe-unblock DNR rule when off)
- **Hover prefetch**:
  - **On hover (fastest)** — prefetch starts after 80ms of hover, regardless of Shift
  - **Only when Shift is held** — prefetch only fires while Shift is pressed during hover (saves bandwidth)
  - **Off** — no prefetch
- **Domain blocklist** — one host per line. Subdomains match too. Example:
  ```
  chase.com
  internal.mycompany.net
  ```

## Development

```bash
bun run dev         # vite dev server with HMR (re-build the unpacked extension to pick up MV3 changes)
bun run build       # production build → dist/
bun run typecheck   # tsc --noEmit
```

## Architecture

This project follows a strict 4-layer **atomic architecture**: `entry → coordinator → molecules → atoms`. Dependencies flow in one direction only.

```
src/
├── entry/          L1 — sole entry points (background, content, options)
├── coordinator/    L2 — orchestration & external API adapters (DNR rules, message bus, settings sync, overlay coordinator)
├── molecules/      L3 — business units (link interceptor, overlay renderer, iframe loader, settings store, options UI)
├── atoms/          L4 — single-responsibility utilities (DOM, URL, domain matching, system page check, modifier keys)
└── styles/         shared CSS (injected into Shadow DOM)
```

See `CLAUDE.md` for layer rules and `docs` references.

## Security note

popWebUp removes `X-Frame-Options` and `Content-Security-Policy` from **sub-frame** (iframe) responses to make embedding work. This narrows site protection against framing attacks **for content shown inside the popWebUp overlay only** — the host page is untouched. The browser's same-origin policy still isolates the iframe from the host page. This trade-off is the same one Arc / Sidekick / SidePanel and similar tools make. If you'd rather not have this rule active, toggle off **Enable popWebUp** in the settings page.

## Roadmap (not in v0.1)

- Stacked multi-overlay (Arc-style nested Little Arcs)
- Customizable trigger key (Shift / Alt / Ctrl)
- Customizable popup size, blur strength
- Recent-preview history
- Firefox / Safari port

## License

MIT
