# Asterion Space: Planets, Satellites and Deep Space Data in One Browser App

Designed and built [Asterion Space](https://asterionspace.co.uk), a free browser-based astronomy app that shows where the planets are on any date, tracks live satellites and spacecraft, and streams NASA Deep Space Network status. It runs with no install and no trackers.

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
Heavy Three.js inspection views are lazy loaded and wrapped in error boundaries so a WebGL failure cannot take down the page. There are no third-party cookies or analytics. A single functional cookie remembers that you have seen the guided tour, and all other state lives in memory. A keyboard command palette (Ctrl/Cmd+K) jumps to any object, and shareable deep links encode the date and selected object.

---

## 4. Code highlights

Excerpts from the repo, trimmed for length.

### Solving Kepler's equation to place a planet
Newton-Raphson iteration on Kepler's equation, capped at eight iterations and stopping early once the correction is tiny.

```ts
export function solveKeplerEquation(meanAnomalyRad: number, eccentricity: number): number {
  let E = meanAnomalyRad;
  for (let i = 0; i < 8; i++) {
    const f = E - eccentricity * Math.sin(E) - meanAnomalyRad;
    const fPrime = 1 - eccentricity * Math.cos(E);
    const delta = f / fPrime;
    E -= delta;
    if (Math.abs(delta) < 1e-8) break;
  }
  return E;
}
```

### Finding the next launch window
The target planet must be a specific angle ahead of the origin at departure. The code compares that with the current angle and solves a modular-arithmetic problem for the days until they line up. Angles wrap at 360 degrees and the relative speed can be negative for an inward transfer, so both directions are handled. Unit tests check Earth to Mars against known values (about 259 days, about 5.6 km/s total delta-v, a roughly 780-day synodic period).

```ts
const relOmega = omega2 - omega1; // deg/day change of the gap between the two bodies
const requiredPhaseAngleDeg = normalizeSignedDeg(180 - omega2 * transferTimeDays);

// Solve: currentPhase + relOmega * t ≡ requiredPhase (mod 360), t >= 0
let diff = requiredPhaseAngleDeg - currentPhaseAngleDeg;
if (relOmega < 0) {
  diff = ((-diff % 360) + 360) % 360;
  daysUntilNextWindow = diff / Math.abs(relOmega);
} else {
  diff = ((diff % 360) + 360) % 360;
  daysUntilNextWindow = diff / relOmega;
}
```

### Earth line of sight between two satellites
For the comms mesh, a link is only drawn if the straight line between two satellites clears the Earth plus 100 km of atmosphere. It finds the closest point on the segment to the Earth's centre and compares squared distances, avoiding a square root in a loop that runs over thousands of satellite pairs.

```ts
function hasEarthLineOfSight(a: Vec3, b: Vec3): boolean {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const lenSq = dx * dx + dy * dy + dz * dz;
  if (lenSq === 0) return true;
  const t = Math.max(0, Math.min(1, -(a.x * dx + a.y * dy + a.z * dz) / lenSq));
  const cx = a.x + t * dx, cy = a.y + t * dy, cz = a.z + t * dz;
  const minClearance = EARTH_RADIUS_KM + ATMOSPHERE_CLEARANCE_KM;
  return cx * cx + cy * cy + cz * cz >= minClearance * minClearance;
}
```

### Refusing to draw a wrong position
SGP4 returns confident numbers even for old or decayed element sets. The wrapper rejects nonsense and labels everything else with how far to trust it.

```ts
if (
  Number.isNaN(geodetic.height) ||
  Number.isNaN(velocityKmS) ||
  geodetic.height < 80 ||
  geodetic.height > 200_000
) {
  return null; // decayed, diverged, or garbage: draw nothing
}
// freshness: CURRENT (<= 3 days), AGING (<= 14 days), STALE (older)
freshness: evaluateOmmFreshness(omm.EPOCH, date.getTime()),
```

### Link previews for a single-page app at the edge
Social crawlers do not run JavaScript, so a normal single-page app gives every shared link the same preview. The Cloudflare Worker rewrites the title, description and Open Graph tags per route and query string, escaping every value because query parameters are user input.

```ts
if (contentType.includes('text/html')) {
  const ogMeta = buildDynamicOgMeta(url);
  let html = await assetResponse.text();
  const safeTitle = escapeXml(ogMeta.title);

  html = html
    .replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${safeTitle}$2`);
    // ...description, canonical, og:image, twitter:* ...
}
```

### Partial failure in the Python aggregation API
Providers fail independently. Running every upstream call in parallel with `return_exceptions=True` means one outage degrades one panel instead of the whole response, and the `errors` map tells the front end exactly what is missing.

```py
results = await asyncio.gather(*sat_tasks, dsn_task, return_exceptions=True)

for group, res in zip(requested_groups, sat_results):
    if isinstance(res, Exception):
        errors[f"satellites:{group}"] = getattr(res, "detail", str(res))
        satellites_by_group[group] = {"group": group, "count": 0, "satellites": []}
    else:
        satellites_by_group[group] = res
```

### A render loop that bypasses React
The planetarium redraws a canvas every frame. Refs and the store's `getState()` keep that loop out of React's render cycle, and distances use a square-root scale so Pluto and Mercury both fit on screen.

```ts
const render = (now: number) => {
  const state = useOrbitalStore.getState();   // no subscription, no re-render
  state.advanceSimulation(now - lastTime);
  // ...draw from state and refs...
  animationFrameId = requestAnimationFrame(render);
};

// Compressed square-root scale fills ~85% of the viewport out to Pluto (~39.5 AU)
return (Math.sqrt(au) / Math.sqrt(42)) * baseScale * 1.06 * zoom;
```

---

## 5. Trade-offs and honest limits
* Planet positions use mean orbital elements in a 2D, coplanar model. They are accurate enough to see the real layout of the solar system, but they are educational estimates, not navigation-grade ephemerides. The app says so.
* Satellite positions are only as good as the latest published element set, which is why the freshness indicator exists.
* Hohmann transfers assume circular, coplanar orbits, so they show the ideal case rather than a real mission design.
* Free upstream providers can go down. The edge layer degrades to a clear error state instead of failing silently.

## 6. Outcome
Asterion Space is live and free to use, covering the planets, Earth satellites, Mars, Moon, Jupiter and Saturn orbiters, the DSN, and interactive 3D spacecraft. It shows that I can take messy third-party data and build a validated, cached, tested and legally careful product around it, end to end, on my own.

## 7. What I would do next
* Add a persistent cache for satellite data so cold edge nodes do not each hit the provider.
* Extend the catalogue of deep space objects and add search by object name or designation.
* Improve planetary accuracy with higher-precision ephemerides.

## Try it
[asterionspace.co.uk](https://asterionspace.co.uk)
