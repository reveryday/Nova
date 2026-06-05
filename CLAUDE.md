# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What Nova is

A minimal local diary app with a "star map" (星谱) view. The frontend is **vanilla ES modules + Vite** (no framework); the desktop shell is **Tauri 2 (Rust)**, packaged as a Windows NSIS installer. UI copy and many code comments are Chinese — preserve bilingual text when editing user-facing flows.

## Commands

```bash
npm install        # install deps (Vite + Tauri CLI only)
npm run dev        # Vite dev server at http://127.0.0.1:5173
npm run build      # production web build -> dist/
npm run preview    # serve built dist/ for verification
npm run tauri:dev  # run the Tauri desktop app in dev (auto-runs `npm run dev`)
npm run dist       # build Windows NSIS installer -> src-tauri/target/release/bundle/nsis/
```

There is **no automated test suite**. Verify changes manually: `npm run build` → `npm run preview` → exercise diary create/edit/delete, view switching, star-map pan/zoom/link, and import/export.

## Architecture

The entire frontend is three root files: `index.html` (shell + both view panes + modal markup), `style.css` (full visual system), and `app.js`. All behavior lives in one `NovaApp` class in `app.js`, instantiated on `DOMContentLoaded`. The constructor wires DOM refs → canvas → `loadData()` → events → starts the `requestAnimationFrame` render loop (`animate()`).

**Two views**, toggled by `switchView()` (header segmented control or keys `1`/`2`): `galaxy` (canvas star map) and `list` (split list/detail pane with an inline editor). The canvas only renders while `currentView === 'galaxy'`.

**Dual persistence** — the key cross-cutting concern. `saveData()` always writes localStorage key `nova_diaries`, AND, when running inside Tauri (detected via `window.__TAURI__`, enabled by `withGlobalTauri: true`), also invokes the Rust `save_data` command. `loadData()` prefers the Tauri file, falling back to localStorage and then the legacy `astro_diaries` key. The Rust side (`src-tauri/src/lib.rs`) exposes exactly two commands, `save_data`/`load_data`, persisting to `nova_diaries.json` in the OS app-data dir. If you add a frontend↔backend call, register the command in the `invoke_handler!` macro in `lib.rs`.

**Data model**: `diaries` is an array of `{ id, date, weather, title, content, x, y }` (x/y are star-map coordinates); `links` is an array of `{ from, to }` diary-id pairs. Persisted shape is `{ diaries, links }`.

**Links logic** (subtle): chronological "default" links are *computed*, not stored — `getDefaultLinks()` chains diaries sorted by date. Only *manual* links are persisted, and `normalizeLinks()`/`normalizeLink()` sort each pair's endpoints (so `from < to`), drop duplicates, and explicitly exclude any pair that is already a default link. When changing link behavior, keep this "defaults are derived, manuals are stored and de-duped against defaults" invariant.

**Star map rendering**: a `camera` (`x, y, zoom` + eased transition targets) maps universe↔screen coords via `universeToScreen()`/`screenToUniverse()`. Pan = drag, zoom = wheel/pinch (cursor-anchored), `fitMapToView()` frames all points. New stars get golden-angle spiral coords (`getNextSpiralCoords()`), or are placed at the cursor on canvas double-click. Star color comes from `WEATHER_COLORS`; Chinese weather labels from `WEATHER_LABELS`.

## Conventions

- Two-space indent; `UPPER_SNAKE_CASE` constants, `camelCase` functions/vars, kebab-case DOM ids/classes. Plain browser APIs — add a dependency only with strong justification (the Vite-only footprint is intentional).
- All user-rendered strings pass through `escapeHTML()` since the UI builds markup via template-literal `innerHTML`.
- `vite.config.js` sets `base: './'` so built assets load via relative paths inside Tauri's webview — do not change to an absolute base.

## Icon updates (non-obvious, from AGENTS.md)

When changing the app icon, update **every** surface together: web assets referenced by `index.html` (`assets/`), all generated Tauri icons under `src-tauri/icons/`, and the embedded Windows executable resource. After running the Tauri icon command, do a clean `npm run dist` rebuild so the new `.ico` is embedded in `nova.exe`. If installed Windows shortcuts still show the old icon, refresh the shortcut `IconLocation`, remove stale duplicate shortcuts, and clear/restart the Explorer icon cache.

## Git

Default branch on remote is typically `main`; the local working branch here is `master` — check before pushing. Use Conventional Commit-style messages, one user-visible change per commit.
