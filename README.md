# RVS Dental College — Indoor Navigation Demo

A mobile-first, frontend-only indoor wayfinding and department navigation web application for **RVS Dental College & Hospital**, built with React, Vite, Tailwind CSS, Zustand, i18next, and interactive SVG floor maps.

> **Demo Notice:** All floor coordinates, room layouts, and routing nodes are bundled as local demo fixtures (`src/data/fixtures.json`) and must be physically verified before clinical deployment. The `/admin` panel operates strictly as a local browser demonstration using `localStorage`.

## Features

- **QR-Based Starting Point**: Scan location QR codes (`/scan` or `/navigate?from=<LOCATION_ID>`) using the browser camera (`html5-qrcode`) or select a starting point manually.
- **Interactive 2D SVG Floor Maps**: Four custom vector floor plans (`GF`, `FF`, `SF`, `TF`) with pinch-to-zoom, pan, floor switching (`[G] [1] [2] [3]`), animated route drawing, start/destination pins, and department color coding.
- **Graph-Based Routing**: Dijkstra's shortest-path algorithm (`src/navigation/dijkstra.js`) supporting same-floor, cross-floor, lift, staircase, accessible (lift-only), and blocked-corridor fallback routing.
- **Multilingual & Voice Support**: Full translations in **English**, **தமிழ் (Tamil)**, and **हिन्दी (Hindi)** (`src/locales/`), Web Speech API voice search, and SpeechSynthesis turn-by-turn audio guidance with speed & mute controls.
- **Manual Rerouting**: "I Lost My Way" flow allowing visitors to scan a nearby QR code, pick their current location, or return to Reception while preserving their active destination.
- **Local Demo Admin Panel (`/admin`)**: Dashboard, department & status management, floor configuration, interactive SVG map node/edge editor with connectivity validation, QR code generator (PNG/SVG/print), announcements, and JSON import/export/reset.

## Installation & Development

```bash
npm install
npm run dev
```

Run automated routing and QR validation tests:

```bash
npm test
```

Build static production assets:

```bash
npm run build
```

## Public QR Base URL & Static Hosting

QR codes link to `<PUBLIC_BASE_URL>/navigate?from=<NODE_ID>` (for example, `/navigate?from=GF_RECEPTION`).

- By default, the app uses `window.location.origin`.
- You can configure a custom **Public QR Base URL** in `/admin` → **Settings & Data**.
- Static hosting SPA fallbacks are included for Netlify/Cloudflare Pages (`public/_redirects`) and Vercel (`vercel.json`) so direct QR links and page refreshes work cleanly.

## Local Data Format

All initial data is stored in `src/data/fixtures.json`:
- `floors`: 4 floor definitions (`GF`, `FF`, `SF`, `TF`) with `unverifiedDemo` flags.
- `departments`: 8 primary departments with numbers, colors, statuses, and clinic IDs.
- `clinics`: 14 UG/PG clinic destinations mapped to graph `nodeId`s.
- `nodes` & `edges`: Configurable `(x, y)` coordinates on a `1000x680` SVG grid and weighted corridor/lift/staircase connections.
- `rooms`: Vector room geometry and doorway coordinates for the SVG renderer.
- `announcements`: Multilingual hospital notices.

Admin edits are saved to `localStorage` as a draft (`rvs_nav_draft_v1`) until **Publish Locally** is clicked (`rvs_nav_published_v1`).
