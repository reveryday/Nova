# Repository Guidelines

## Project Structure & Module Organization

Nova is a Vite-powered single-page frontend app. The current source lives at the repository root:

- `index.html` defines the app shell, sidebar navigation, modal markup, and font/style references.
- `app.js` contains the main interactive behavior, state management, seed diary data, and UI rendering logic.
- `style.css` contains the complete visual system and responsive layout rules.
- `package.json` and `package-lock.json` define the Vite toolchain.

Keep generated output such as `dist/` and dependency folders such as `node_modules/` out of source control. If the app grows, prefer focused folders such as `src/`, `assets/`, and `tests/`.

## Build, Test, and Development Commands

- `npm install`: install dependencies from `package-lock.json`.
- `npm run dev`: start the local Vite development server with hot reload.
- `npm run build`: produce a production build in `dist/`.
- `npm run preview`: serve the built `dist/` output locally for verification.

Run commands from the repository root.

## Coding Style & Naming Conventions

Use modern ES modules and plain browser APIs unless a dependency is justified. Keep JavaScript constants in `UPPER_SNAKE_CASE`, functions and variables in `camelCase`, and DOM ids/classes in descriptive kebab-case. Match the existing two-space indentation.

CSS should stay organized by component or screen area. Preserve the Chinese UI copy and bilingual comments when editing user-facing flows.

## Testing Guidelines

No automated test suite is configured yet. For now, verify changes with:

1. `npm run build`
2. `npm run preview`
3. Manual checks in the browser for diary creation/editing, navigation views, modal behavior, and responsive layouts.

When adding tests, prefer a lightweight Vite-compatible setup such as Vitest for unit tests and Playwright for browser workflows. Name tests after behavior, for example `diary-entry.test.js`.

## Commit & Pull Request Guidelines

This repository has no committed history yet, so use concise Conventional Commit-style messages such as `feat: add diary search` or `fix: preserve entry dates`. Keep each commit focused on one user-visible change or maintenance task.

Pull requests should include a short summary, testing steps performed, screenshots or screen recordings for UI changes, and any known limitations. Link related issues when available.

## Agent-Specific Instructions

Before editing, inspect the relevant root files and avoid unrelated rewrites. Prefer small, direct changes that preserve the current macOS-light visual direction and Vite-only dependency footprint.

When updating the Nova icon, update every icon surface together: web assets referenced by `index.html`, all generated Tauri icons under `src-tauri/icons/`, and the Windows installer/executable resources. After regenerating icons with the Tauri icon command, run a clean desktop rebuild so the new `.ico` is embedded in `src-tauri/target/release/nova.exe`; if installed Windows shortcuts still show the old icon, refresh the Start Menu/Desktop shortcut `IconLocation`, remove stale duplicate shortcuts, and clear/restart Windows Explorer icon cache before considering the update complete.
