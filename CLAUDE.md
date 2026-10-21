# CLAUDE.md

Guidance for working with this repository.

## Commands

- **Run**: `python3 -m http.server 8000`, then open http://localhost:8000
- **Do not open `index.html` via `file://`**. The app is ES modules (`<script type="module" src="./main.js">`), which browsers block on that protocol.
- **Lint / tests**: none configured.
- **Build**: none. Static files only.

## Architecture

- `index.html` — markup. Tailwind comes from the CDN script in the head, with `steam` colors in `tailwind.config`.
- `main.js` — entry; registers the service worker and calls `initUIComponents()` on `DOMContentLoaded`.
- `store.js` — `Store` singleton, `localStorage` key `steamCalendarEvents`.
- `components.js` — form, list, export buttons, presets, guide import.
- `schedule.js` — reads sale tables from a Steam guide. Keeps events that have not ended. Times are 20:00 Europe/Moscow. Fetched via `r.jina.ai` because Steam does not allow browser CORS.
- `export.js` — ICS download and clipboard. `DTSTART` / `DTEND` are UTC via `toISOString`. The selected timezone is `X-CUSTOM-TIMEZONE` only.
- `utils.js` — escaping, date formatting, Steam URL normalization.
- `service-worker.js` — cache-first. Bump `CACHE_NAME` after asset changes.

## Notes

- UI copy is Russian.
- Preset buttons use `data-preset`, not inline `onclick`.
- Generated file format is `.ics` (iCalendar).
