# I built a website that shows where every planet is on any date, and it taught me how much open space data exists

*Tags: webdev, typescript, react, threejs, space, opensource*

I wanted a simple thing: open a page, pick a date, and see where the planets actually are. Not a screenshot, not a static diagram, and not a heavy desktop planetarium. Just a live view I could scrub through time.

That turned into [Asterion Space](https://asterionspace.co.uk), a free browser-based astronomy app. You can watch the solar system move, track satellites in real time, see which NASA Deep Space Network dishes are talking to which spacecraft, and inspect 3D models of spacecraft. There is nothing to install and there are no trackers.

This post covers what it does, how it is built, what went wrong, and the thing that surprised me most: how much open data about space is just sitting there for anyone to use.

## What it does

- **2D planetarium.** Planets move along true elliptical orbits for whatever date you choose. For each body you get its current orbital speed, its distance from Earth and how long light takes to reach us from it. A toggleable asteroid belt includes Vesta, Psyche and Bennu.
- **Time travel with links.** Every view can be shared as a link that encodes the date and the selected object, so you can send someone the sky on 20 July 1969 with the Apollo lunar module selected.
- **Transfer planner.** Pick any two planets and it draws a Hohmann transfer ellipse, with the fuel burns needed, the flight time and the date of the next launch window.
- **Live satellite tracking.** Space stations, GPS, weather satellites, Iridium, OneWeb and more, with a 24-hour overhead pass predictor for a set of cities.
- **Planetary orbiters.** Spacecraft around Mars, the Moon, Jupiter and Saturn, such as MAVEN, Juno and the Mars orbiters.
- **Deep Space Network live.** The antenna status at Goldstone, Madrid and Canberra, refreshed every 15 seconds.
- **3D inspection.** Spin and zoom spacecraft models, and compare two worlds side by side for size and surface gravity.
- **Keyboard first.** Ctrl/Cmd+K opens a command palette that jumps to any object or replays moments like the Voyager 2 Neptune flyby.

## The surprise: how much open data there is

I started this project assuming I would have to scrape websites or build a dataset by hand. I was wrong. Here is what I ended up using, all free:

| Need | Source |
| --- | --- |
| Earth satellites | CelesTrak, which publishes orbital element sets for whole families of satellites |
| Deep Space Network status | NASA JPL's DSN Now feed |
| Planet and body facts | NASA NSSDC fact sheets and JPL Solar System Dynamics |
| 3D spacecraft models | NASA's public 3D resources repository, plus an MIT-licensed collection of over 200 models |

I think many developers do not realise this exists. If you have ever wanted to build something with real, live space data, the barrier is much lower than you would expect.

## How it is built

- **Front end:** React 19, TypeScript and Vite, styled with Tailwind CSS v4. 3D uses Three.js through React Three Fiber, and state lives in Zustand.
- **Edge layer:** A Cloudflare Worker sits between the browser and every data provider.
- **Python service:** A FastAPI service implements the same aggregation endpoints, using an async cache.
- **Maths:** Kepler's equation, SGP4 (through the satellite.js library), Hohmann transfers and pass prediction, all as small pure TypeScript functions with unit tests.

The idea that held everything together was simple: **the browser never talks to a data provider directly.** Everything goes through one controlled layer. That single decision solved most of the problems below.

## The hardest part: loading and keeping track of so many kinds of object

Planets are easy. There are eight of them. The difficulty starts when you want planets, dwarf planets, asteroids, thousands of satellites, spacecraft and antenna dishes in one app. Each comes from a different place, in a different format, changing at a different speed.

### Problem 1: different shapes of data
Planets are calculated from orbital elements. Satellites arrive as orbital element records. The Deep Space Network arrives as XML. 3D models are files. I gave each its own small, tested parser or calculator, and made them all feed one shared set of types.

### Problem 2: different speeds
DSN status changes every few seconds. Satellite element sets change over hours. Planet positions are never fetched at all, they are calculated. So each feed gets a cache lifetime that matches how fast it really changes: four hours for satellites, fifteen seconds for the DSN. This also keeps me a polite client of free services. A free API is a favour, not a right, and one request per visitor would be rude.

### Problem 3: not letting the proxy be abused
A proxy that fetches whatever URL it is given is an open relay. Mine only accepts a fixed list of satellite groups, validates every object ID against a strict pattern, and refuses anything that is not a simple read request. It also validates upstream satellite data with Zod schemas, so a malformed response is rejected at the edge instead of crashing the page.

### Problem 4: data that goes stale
This one surprised me. A satellite's position is calculated from an element set published at a particular time. The older that set is, the less you should trust the result, and the calculation will still happily give you a confident number.

So every satellite carries a freshness label: current for three days or less, aging up to 14 days, stale after that. The propagation code also throws away results that are physically nonsensical, such as an altitude below 80 km (it has re-entered) or a calculation that returns NaN. Showing nothing is better than showing a wrong position.

### Problem 5: licensing
Every texture and 3D model has a licence, and getting one wrong is a real problem. Rather than keep this in a spreadsheet and hope, I made it part of the code. Each asset has a licensing status in a registry, and only assets marked approved are ever returned for rendering. Anything under review is blocked automatically and the app falls back to a procedural model instead. There is also a written asset register, and attributions show up in the app.

## Code deep dive: the genuinely tricky parts

These are real excerpts from the repo, trimmed for length. The pattern across all of them is the same: keep the maths in small pure functions, and keep the awkward real-world problems (bad data, failing providers, crawlers) at the edges.

### 1. Placing a planet: solving Kepler's equation

You cannot rearrange Kepler's equation to give a planet's position directly, so it is solved iteratively with Newton-Raphson. Eight iterations is a hard cap, and in practice it stops much earlier once the correction is tiny.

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

From the eccentric anomaly I get the position in the orbital plane, then rotate it by the argument of perihelion:

```ts
const E = solveKeplerEquation(M, body.eccentricity);
const xOrb = a * (Math.cos(E) - e);
const yOrb = a * Math.sqrt(1 - e * e) * Math.sin(E);

const xAU = xOrb * cosW - yOrb * sinW;
const yAU = xOrb * sinW + yOrb * cosW;
```

Spacecraft such as Voyager do not follow a simple ellipse, so they use interpolated waypoints instead, with linear extrapolation once they pass the final one. That is how Voyager keeps moving out into interstellar space on a date well past its last tracked position.

### 2. When can you launch to Mars? A phase-angle problem

A Hohmann transfer only works if the target planet is in the right place when you leave. The code works out how far ahead of the origin the target must be, compares that with where it is now, and solves for how many days until the two line up again.

```ts
// Half-period of the transfer ellipse
const transferTimeSec = Math.PI * Math.sqrt((aTransKm ** 3) / MU_SUN_KM3_S2);
const transferTimeDays = transferTimeSec / SEC_PER_DAY;

const omega1 = 360 / origin.orbitalPeriodDays;
const omega2 = 360 / target.orbitalPeriodDays;
const relOmega = omega2 - omega1; // how fast the gap between them changes

// Target must be this far ahead of the origin at launch
const requiredPhaseAngleDeg = normalizeSignedDeg(180 - omega2 * transferTimeDays);
const currentPhaseAngleDeg = normalizeSignedDeg(lon2 - lon1);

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

The fiddly part is the modular arithmetic: angles wrap at 360 degrees, the relative speed can be negative (an outer planet is slower than an inner one), and you always need the *next* window, never one in the past. The unit tests check it against known values: an Earth to Mars transfer of about 259 days, a total delta-v of about 5.6 km/s, a Mars lead angle of roughly 44 degrees at launch, and a synodic period of about 780 days. That last number is why missions to Mars cluster roughly every 26 months.

### 3. Can two satellites see each other, or is Earth in the way?

The comms mesh draws links between satellites, but only if the straight line between them does not pass through the Earth. This is a geometry problem: find the point on the line segment closest to the centre of the Earth, and check it clears the surface plus 100 km of atmosphere.

```ts
function hasEarthLineOfSight(a: Vec3, b: Vec3): boolean {
  const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
  const lenSq = dx * dx + dy * dy + dz * dz;
  if (lenSq === 0) return true;

  // Parameter of the closest point to Earth's centre, clamped to the segment
  const t = Math.max(0, Math.min(1, -(a.x * dx + a.y * dy + a.z * dz) / lenSq));

  const cx = a.x + t * dx, cy = a.y + t * dy, cz = a.z + t * dz;
  const minClearance = EARTH_RADIUS_KM + ATMOSPHERE_CLEARANCE_KM;
  return cx * cx + cy * cy + cz * cz >= minClearance * minClearance;
}
```

Notice it compares squared distances and never calls `Math.sqrt`. With 140 satellites that is nearly 10,000 pairs, recalculated every few seconds, so avoiding square roots in the inner loop is a cheap and worthwhile win. I also cap each satellite at four links so the globe stays readable.

### 4. Predicting when a satellite passes overhead

For each pass I step through the next 24 hours, propagate the satellite with SGP4, convert to look angles from the observer, and run a small state machine that notices when the satellite rises above the minimum elevation and when it sets again.

```ts
for (let i = 0; i <= totalSteps; i++) {
  const tMs = startMs + i * stepSec * 1000;
  const date = new Date(tMs);
  const pv = satellite.propagate(satrec, date);
  if (!pv || !pv.position || typeof pv.position === 'boolean') continue;

  const ecf = satellite.eciToEcf(pv.position, satellite.gstime(date));
  const look = satellite.ecfToLookAngles(observerGd, ecf);
  const elDeg = look.elevation * RAD_TO_DEG;

  if (elDeg >= minElevationDeg) {
    if (!inPass) { inPass = true; riseTimeMs = tMs; maxEl = elDeg; /* ... */ }
    else if (elDeg > maxEl) { maxEl = elDeg; maxElTimeMs = tMs; }
  } else if (inPass) {
    inPass = false;
    passes.push({ riseTimeMs, maxElevationTimeMs: maxElTimeMs, setTimeMs: tMs, maxElevationDeg: maxEl /* ... */ });
    if (passes.length >= 6) break;
  }
}
```

The trade-off here is the step size. A 45 second step is cheap but means rise and set times are only accurate to within about that, which is fine for "look up at 21:14" but not for precise timing. I chose speed over precision and said so in the app.

### 5. Refusing to draw wrong positions

SGP4 will cheerfully return numbers for an element set that is weeks old, or for a satellite that has already re-entered. So the propagation wrapper checks for both before anything reaches the screen:

```ts
if (
  Number.isNaN(geodetic.height) ||
  Number.isNaN(velocityKmS) ||
  geodetic.height < 80 ||
  geodetic.height > 200_000
) {
  return null; // decayed, diverged, or garbage: draw nothing
}

// ...and every result carries how much to trust it
freshness: evaluateOmmFreshness(omm.EPOCH, date.getTime()), // CURRENT <=3d, AGING <=14d, else STALE
```

### 6. A single-page app that still gets proper link previews

Social crawlers such as LinkedIn and Twitter read the HTML your server returns and do not run JavaScript. A normal single-page app returns the same HTML for every URL, so every shared link looks identical. My Cloudflare Worker intercepts the HTML and rewrites the title, description and Open Graph tags for each route, so a link like `/?date=1969-07-20&select=apollo-lunar-module` previews as that specific moment.

```ts
if (contentType.includes('text/html')) {
  const ogMeta = buildDynamicOgMeta(url);
  let html = await assetResponse.text();
  const safeTitle = escapeXml(ogMeta.title);   // every value is escaped before injection

  html = html
    .replace(/<title>[^<]*<\/title>/, `<title>${safeTitle}</title>`)
    .replace(/(<meta\s+property="og:title"\s+content=")[^"]*(")/, `$1${safeTitle}$2`)
    // ...description, canonical, og:image, twitter:* ...

  html = html.replace(
    '</head>',
    `<script id="orbital-route-jsonld" type="application/ld+json">${buildRouteJsonLd(url)}</script></head>`,
  );
  // ...
}
```

Two details I am glad I got right: the query parameters come from the URL, which means they are user input, so everything is escaped before it goes back into HTML; and the JSON-LD has `<` replaced with its unicode escape so injected data can never close the script tag early.

### 7. When one provider is down, don't take the page down

The Python service has one endpoint that returns satellites and DSN data together. If one provider fails, you still want the rest. `asyncio.gather` with `return_exceptions=True` lets every upstream call run in parallel and fail independently:

```py
results = await asyncio.gather(*sat_tasks, dsn_task, return_exceptions=True)

for group, res in zip(requested_groups, sat_results):
    if isinstance(res, Exception):
        errors[f"satellites:{group}"] = getattr(res, "detail", str(res))
        satellites_by_group[group] = {"group": group, "count": 0, "satellites": []}
    else:
        satellites_by_group[group] = res
```

The response always has the same shape, with an `errors` map saying what failed, so the front end can show "DSN unavailable" next to a perfectly working satellite view.

### 8. A render loop that React does not get in the way of

The planetarium is a canvas redrawn on every animation frame. If every frame went through React state, the app would re-render constantly. Instead the loop reads from refs and calls the store's `getState()` directly, so React only re-renders for real UI changes.

```ts
// Mirror state into refs so the render loop never waits on React
const zoomRef = useRef(zoom);
zoomRef.current = zoom;

const render = (now: number) => {
  const state = useOrbitalStore.getState();   // no subscription, no re-render
  state.advanceSimulation(now - lastTime);
  // ...draw everything from state and refs...
  animationFrameId = requestAnimationFrame(render);
};
```

Distances are also drawn on a square-root scale, because on a true scale the inner planets would be crowded into the middle while Pluto sits off the edge of the screen:

```ts
// Compressed square-root scale fills ~85% of the viewport out to Pluto (~39.5 AU)
return (Math.sqrt(au) / Math.sqrt(42)) * baseScale * 1.06 * zoom;
```

There is a toggle for the true scale, and the maths never changes: the scale only affects how things are drawn, not where they are calculated to be.

## Three smaller things I enjoyed

**Kepler's equation.** To place a planet you need to solve an equation that cannot be rearranged to give the answer directly. The classic fix is Newton-Raphson iteration: guess, check the error, correct, repeat. For planet orbits it converges in a handful of steps, so it is fast enough to run for every body on every frame.

**Being honest about accuracy.** Planet positions use mean orbital elements in a flat, 2D model. That is great for seeing the true layout of the solar system and the right relative positions, but it is not navigation grade, and the app says so plainly. Hohmann transfers assume circular, coplanar orbits, so they show the ideal case. I would rather label limits clearly than pretend.

**Privacy.** There are no third-party cookies, no analytics trackers and no ads. The app sets a single functional cookie that remembers you have already seen the guided tour, and everything else lives in memory. That kept the privacy policy short and honest.

## What I would do differently

- Add a persistent cache for satellite data, so a cold edge location does not have to fetch it again from the provider.
- Expand the catalogue of deep space objects and add search by name or designation.
- Use higher-precision ephemerides for the planets.

## Try it

Have a play with [asterionspace.co.uk](https://asterionspace.co.uk). Scrub to your birthday, try a transfer from Earth to Mars, or look at which DSN dish is talking to Voyager right now.

If you find a bug, or an object I should add, I would love to hear about it. You can find me on [LinkedIn](https://www.linkedin.com/in/thomas-cook-se/) and [GitHub](https://github.com/tomhcook), and there is a full [case study on my portfolio](https://tomhcook.github.io/code-problems/solutions/casestudies/asterion-space).

*Data from CelesTrak and NASA/JPL. All positions are educational estimates and are not for navigation or safety-critical use.*
