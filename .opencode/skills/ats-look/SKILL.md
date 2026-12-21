---
name: ATS Look
description: Apply or refresh the ATS look & feel on the Sink web front-end; use when ATS styles change (rebrand, new owner) or when Sink styling drifts from ATS.
---

# ATS Look → Sink

Sink (SvelteKit 5 + Bootstrap 5 in `web/`) is styled to mimic the ATS app served by Tomcat at
`http://localhost:8080/ats/`. This skill keeps the two in sync. The user has several ATS branches with
the same structure — ask for the webapp root path when you need it; never hardcode one.

## Sources of truth (ATS)

Under `<ATS-WEBAPP>` (path supplied by the user on demand), typically `.../ats/src/main/webapp/`:

- Compiled theme (what the browser actually gets): `dev_ux/css/mgs-bootstrap.css`.
- SCSS tokens: `dev_ux/css/bootstrap5/mhme/_1_mhme_variables.scss` (colors, grays, radii, fonts),
  `_1_mhme_components.scss`, `_1_mhme_layout.scss`.
- Legacy layer (some overrides still served): `dev_ux/css/layout/mgs-bootstrap/*.scss` — table and
  focus-state overrides live here.
- Fonts: `font/nunito-latin-wght-normal.woff2`, `font/nunito-latin-400-normal.woff2`,
  `font/material-symbols-outlined-latin-400-normal.woff2`.

Extract current values from the compiled CSS instead of guessing:

```sh
CSS=<ATS-WEBAPP>/dev_ux/css/mgs-bootstrap.css
sed -n "$(grep -n '^\.btn-primary {' $CSS | head -1 | cut -d: -f1),+14p" $CSS   # buttons
grep -n 'NAV.mainNav\|HEADER#header\|FOOTER' $CSS | head                        # chrome
```

## Current design tokens (as applied in Sink)

- Font: `Nunito Variable, Nunito, Roboto, Helvetica, Arial, sans-serif`, base `.875rem`.
- Colors: primary `#0030D2`, secondary `#cce0fe`, tertiary `#0a1540`, success `#265C1D`,
  info `#4F5C7B`, warning `#F2B127`, danger `#D80000`, light `#e9e7f7`, dark `#230939`;
  grays `#f9f9f9 … #212121`.
- Radii: `2px` everywhere (`$border-radius-sm: 0`). Links: primary, no underline, underline on hover
  (except list-group item links — see below).
- Body white; borders `rgba(0,0,0,.15)`; card shadow `0 .175rem .55rem rgba(0,0,0,.15)` with no border.
- Dropdown hover `rgba(0,48,210,.2)`; tabs: `nav-underline`, uppercase gray labels, active `#0a1540`.
- Focus states (no glow anywhere): `.form-control:focus` / `.form-select:focus` /
  `.btn-outline-secondary:focus-visible` border `#0a1540`; `.btn:focus-visible { box-shadow: none }`.
- Buttons: `.btn-outline-secondary` text `#212121` (same as Date-filter label), hover keeps normal look,
  focus adds the dark border only.
- Tables: `thead th` background `#f9f9f9`, text `0.75rem #666` uppercase weight 600, padding
  `.75rem .65rem`; row hover `#f9f9f9` via `--bs-table-hover-bg` + `table-hover`.
- List groups: item links not underlined on hover; on an `active` row `.badge.bg-secondary` gets a
  `1px solid #616161` border so it doesn't blend into the `#cce0fe` active background.

## Where Sink styling lives

- `web/src/app.scss` — @font-face blocks, theme variables (before Bootstrap imports), and overrides:
  `.btn-icon`, `.check-icon`, `.nav-underline`, `.ats-modal`, Prism token palette, `.form-check-input`,
  table/focus/list-group/modal rules above, `--bs-box-shadow-sm`.
- `web/static/fonts/` — self-hosted woff2 (referenced as `/sink/fonts/...`; base path is `/sink`).
  Material Symbols is a tiny subset (see Pitfalls).
- Components: `web/src/lib/Search.svelte` (filter dropdowns with ✓ `check-icon`, icon buttons, help
  modal with focus trap), `web/src/lib/Item.svelte` (tabs, cards, headers table),
  `web/src/routes/+page.svelte` (list card).

## Keyboard / interaction patterns

- Bootstrap's delegated handlers (dropdown etc.) are registered on `document` in **capture** phase and
  call `stopPropagation` on ArrowUp/ArrowDown, so element-level `onkeydown` never sees arrows. Custom
  arrow-key navigation must listen on `window` with capture and `stopPropagation` itself (see
  `handleFilterKeydown` in `Search.svelte`).
- BS 5.3 list-group hover variable is `--bs-list-group-action-hover-bg` (not `--bs-list-group-hover-bg`).
- Help modal: Tab trapped via `onkeydown` wrap at first/last focusable, initial focus on first button,
  focus restored to the trigger on close, Escape closes.

## Workflow when ATS changes

1. Re-extract tokens from `mgs-bootstrap.css` / mhme SCSS (commands above); diff against the token list here.
2. Update `web/src/app.scss` variables/overrides to match; keep custom class names (purgecss keeps only
   selectors present in `build/**/*.js`).
3. If a new asset type is embedded (fonts, images), add it to the `#[include]` list in `src/server.rs`
   (`rust_embed`, folder `web/build`) — otherwise it 404s at runtime.
4. Build and run:
   ```sh
   cd web && npm run build        # also runs purgecss postbuild
   cd .. && cargo build --release # embeds web/build at compile time
   ./target/release/sink --port 8090   # 8080 is Tomcat/ATS; kill the old PID first!
   ```
5. Verify: `curl` the page, the CSS hash from `build/index.html`, and font URLs (all must be 200).
   A running server keeps the OLD embed — always restart after `cargo build`.
6. Visual check against ATS: log in at `<ATS-WEBAPP>/../ats/login.hms`-style URL on `:8080`, follow
   redirects to the dashboard; every URL carries a per-login `_ref` param. Credentials: ask the user.

## Pitfalls

- purgecss strips CSS rules whose selectors never appear in JS — custom classes must be used in markup.
- Icon spans need BOTH `material-symbols-outlined` and their layout class, else the ligature renders as text.
- Badge contrast: `.badge.bg-secondary` needs dark text (`#212121`) on `#cce0fe`.
- Don't re-add `border` to card containers; ATS cards are borderless with the shadow above.
- Bootstrap's table cell rule paints white over a `thead` background — set `background-color` on
  `thead th`, not just on `thead`.
- Material Symbols font is subset to the icons in use (`help`, `close`, `content_copy`, `check`) via the
  Google Fonts API `text=` parameter (~7 KB vs 323 KB). Regenerate the same way when adding an icon.
- Vite config uses terser with `drop_console: true` — `console.log` is stripped from production builds;
  debug with `window.*` side effects instead.
- For keyboard/focus behavior, verify with headless Chrome over CDP
  (`google-chrome --headless=new --remote-debugging-port=9222`, drive via WebSocket: `Runtime.evaluate`,
  `Input.dispatchKeyEvent`, `Page.captureScreenshot`).