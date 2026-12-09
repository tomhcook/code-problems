# Asterion Space: Planets, Satellites and Deep Space Data in One Browser App

Designed and built [Asterion Space](https://asterionspace.co.uk), a free browser-based astronomy app that shows where the planets are on any date, tracks live satellites and spacecraft, and streams NASA Deep Space Network status. It runs with no install and no cookies.

## At a glance
* **Problem**: Space data is plentiful and free, but it is scattered across many providers, formats, update rates and licences. Putting it on one screen, accurately and responsibly, is the hard part.
* **Approach**: A small edge proxy that validates and caches every upstream feed, plus a library of pure, unit-tested orbital maths shared by the client and server.
* **Scope**: Solo project covering design, front end, edge API, Python service, data licensing and SEO.
* **Outcome**: Live at [asterionspace.co.uk](https://asterionspace.co.uk) with a 2D planetarium, satellite tracking, a comms mesh globe, live DSN telemetry and 3D spacecraft inspection.

## Technical Showcase
* **Role**: Solo developer (product, design, front end, backend, infrastructure)
* **Front end**: React 19, TypeScript, Vite, Tailwind CSS v4, Three.js / React Three Fiber, Zustand, TanStack Query
* **Edge / API**: Cloudflare Worker with strict allowlists, Zod validation, response caching and security headers
* **Backend**: Python (FastAPI, httpx) aggregation service mirroring the same endpoints, with an async TTL cache and pytest tests
* **Orbital maths**: Kepler solver, SGP4/SDP4 via satellite.js, Hohmann transfers, overhead pass prediction (Vitest)
* **Data sources**: CelesTrak GP/OMM, NASA JPL Deep Space Network, NASA NSSDC / JPL SSD, NASA 3D Resources, Space Radar models

---

## 1. The Challenge
I wanted to see where things in the solar system actually are on a given date, without opening a heavy desktop planetarium. I assumed I would need to build or scrape most of the data myself. Instead I found how many open space data sources exist, and that was where the real difficulty was.

The hard part was **loading and keeping track of many different kinds of space object**:

1. **Different shapes of data.** Planets come from orbital elements. Earth satellites come as CelesTrak OMM records. Deep space antennas come as NASA XML. Spacecraft models are 3D files.
2. **Different update rates.** DSN status changes every few seconds. Satellite element sets change over hours and days. Planet positions are computed, not fetched.
3. **Fair use.** Free providers expect polite clients. Hitting them once per visitor is not acceptable.
4. **Data that goes bad.** A satellite element set that is two weeks old gives a confident but wrong position. Decayed orbits can produce nonsense.
5. **Licensing.** Every texture and 3D model has its own licence, and a wrong one is a legal problem.

---

## 2. Architecture

```text
Upstream                         Cloudflare Edge + shared maths                Browser
────────                         ──────────────────────────────                ───────
CelesTrak GP/OMM  ──▶ /api/satellites (cached 4h)  ──▶ satellitePropagation ──▶ Planet tracking, 3D mesh
NASA JPL DSN XML  ──▶ /api/dsn (cached 15s)        ──▶ dsnParser            ──▶ DSN live map
NASA NSSDC / JPL  ──▶ solarSystemData + kepler + hohmann                     ──▶ 2D planetarium
NASA / Space Radar GLB ──▶ modelRegistry (licence gate)                      ──▶ Lazy 3D inspection
```

The browser never talks to a provider directly. Everything goes through the Worker, which keeps providers happy, lets me validate data once, and keeps the client simple.

---

## 3. How the hard problems were solved

### Many sources, one allowlist
The Worker only fetches from a fixed set of satellite catalogue groups (space stations, GPS, weather, TDRS, Iridium, OneWeb and others). Any other request is rejected with a 400 before it can reach an upstream provider. The object IDs for model lookups are also validated against a strict pattern. This stops the proxy being used as an open relay and keeps the number of upstream calls bounded.

### Cache by how fast the data really changes
Each feed gets a cache lifetime that matches its real update rate: **4 hours** for satellite element sets (respecting CelesTrak fair use) and **15 seconds** for the DSN feed (matching NASA's own cadence). The Python service implements the same idea with an async-safe in-memory TTL cache. Upstream failures return a clear 502 with an empty list rather than breaking the page.

### Validate at the edge
Satellite records are parsed with Zod schemas in the Worker, so malformed upstream data is rejected before it reaches the browser. The DSN XML is parsed by a dedicated, unit-tested parser (with a Python equivalent in the backend).

### Treat stale data honestly
Every satellite carries a freshness status based on the age of its element set relative to the time being viewed: **current** (3 days or less), **aging** (up to 14 days) or **stale** (older). The propagation code also returns nothing for decayed or diverged orbits (altitude below 80 km or implausibly high, or NaN results) instead of drawing a wrong position.

### Do the maths in pure functions
Orbital calculations live in a shared folder as plain TypeScript with no UI dependencies:
* **Kepler solver**: Newton-Raphson iteration on Kepler's equation for true elliptical orbits, with waypoint interpolation for spacecraft such as Voyager.
* **SGP4/SDP4** propagation through satellite.js for Earth satellites.
* **Hohmann transfer planner**: delta-v for both burns, flight time, phase angle, synodic period and the next launch window.
* **Overhead pass predictor**: 24 hours ahead, with a minimum elevation filter, for preset observer locations.

Because they are pure functions, each one has its own unit tests, and they can run on the server or in the browser.

### Make licensing a code path, not a spreadsheet
Every 3D model and external asset is recorded in a registry with a licensing status. Only assets marked approved (or approved with attribution) are returned for rendering. Anything under review, restricted or disallowed is withheld, and the app falls back to a procedural model. A written asset register backs this up, with attribution shown in the app.

### Keep the app fast and private
Heavy Three.js inspection views are lazy loaded and wrapped in error boundaries so a WebGL failure cannot take down the page. The app sets no cookies and uses no local storage. A keyboard command palette (Ctrl/Cmd+K) jumps to any object, and shareable deep links encode the date and selected object.

---

## 4. Trade-offs and honest limits
* Planet positions use mean orbital elements in a 2D, coplanar model. They are accurate enough to see the real layout of the solar system, but they are educational estimates, not navigation-grade ephemerides. The app says so.
* Satellite positions are only as good as the latest published element set, which is why the freshness indicator exists.
* Hohmann transfers assume circular, coplanar orbits, so they show the ideal case rather than a real mission design.
* Free upstream providers can go down. The edge layer degrades to a clear error state instead of failing silently.

## 5. Outcome
Asterion Space is live and free to use, covering the planets, Earth satellites, Mars, Moon, Jupiter and Saturn orbiters, the DSN, and interactive 3D spacecraft. It shows that I can take messy third-party data and build a validated, cached, tested and legally careful product around it, end to end, on my own.

## 6. What I would do next
* Add a persistent cache for satellite data so cold edge nodes do not each hit the provider.
* Extend the catalogue of deep space objects and add search by object name or designation.
* Improve planetary accuracy with higher-precision ephemerides.

## Try it
[asterionspace.co.uk](https://asterionspace.co.uk)
