# AGENTS.md

Static PWA that generates `.ics` calendar files for Steam events. Vanilla ES6 modules, no build step, no package.json, no lint/test tooling.

## Run

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

**Never open `index.html` via `file://`** — the app uses ES modules (`<script type="module" src="./main.js">`), which browsers block on the `file://` protocol.

## Architecture

- `main.js` — entrypoint; registers the service worker, then calls `initUIComponents()` on `DOMContentLoaded`.
- `store.js` — `Store` class + singleton `store`; CRUD over `localStorage` key `steamCalendarEvents` (events serialized as ISO strings, revived as `Date` objects). `subscribe()` notifies the list.
- `components.js` — UI: form, list, export buttons, presets. `initUIComponents()` returns `{ form, list, export, preset }`. Call it only after the DOM is ready; the components bind immediately and do not wait for another `DOMContentLoaded`.
- `export.js` — ICS generation/download/copy. `DTSTART`/`DTEND` are UTC via `toISOString` (same instant the form stored). The selected timezone is written as `X-CUSTOM-TIMEZONE` and does not shift the timestamps. UID is `${event.id}@steamcalendar`.
- `schedule.js` — imports Steam guide tables (`.bb_table` inside `.subSection`). Upcoming events only; start/end at 20:00 Europe/Moscow. The page is fetched via `https://r.jina.ai/` because steamcommunity.com does not send CORS headers.
- `utils.js` — escaping, date formatting, Steam URL normalization.

## Gotchas

- **Presets use `data-preset`**: buttons in `index.html` carry `data-preset="sale"` (and `winter_sale`, `autumn_sale`, `release`, `event`, `free_game`). `EventPresetComponent` binds those clicks. `release` starts tomorrow and lasts 2 hours; the others start now.
- **Tailwind is the CDN script** in `index.html` (`https://cdn.tailwindcss.com`) plus the `steam` color extension. Utility classes such as `grid`, `text-steam-blue`, and `bg-steam-medium` come from that script. `style.css` only adds inputs, buttons, card hover, and the fade-in.
- **Service worker is cache-first**. After JS/HTML/CSS changes, bump `CACHE_NAME` in `service-worker.js`, or the browser keeps the previous modules.
- **UI is Russian**: labels, presets, and alerts in `index.html`, `components.js`, and `export.js` stay in Russian.
