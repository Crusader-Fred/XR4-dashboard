# XR4 Timing

XR4 race-engineering timing website: live timing, timing analysis, start practice, track timer, multi-car stopwatch and countdown clock, with RaceBox Mini S over Web Bluetooth.
Differences so far: redesigned Live timing console (session bar, dense timing table with session/personal best colours, circuit-style live track map, empty states, line icons). Timing maths and RaceBox code are unchanged.

---

# XR4 Track Timer

Private, buildless prototype using Inter and the Track Timer workflow reviewed with Fredrick. This is independent code; no private Evans GP source, driver records or telemetry are included.

## Implemented

- F1 category: one most recent recorded F1 layout per venue. The 25 Nov 2026 snapshot includes 78 F1DB raced/scheduled venues and five source-evidenced calendar-only venues (83 total). All 78 raced/scheduled venues have a documented reference diagram; 32 have geographically screened outlines and seven have approximate, sourced start/finish presets. Calendar-only/provisional historical coverage is not exhaustive. See `dist/f1-catalogue-sources.txt`.
- Setup conditions are independent checkboxes combined with AND. F1 membership does not require a GPS outline or a timing preset. Documented diagram, geographic route and timing readiness are distinct. A geographic source's first vertex is never assumed to be the timing line.
- Presets remain editable and removable; Save timing line stores a local override and Restore preset timing line restores the bundled original. Previously saved timing setups migrate without replacing user gates. No sessions are changed.

- Bundled worldwide public circuit catalogue, country / timing setup / type filters, paginated outline cards, alias-aware local search, explicit online Photon search, and 50 km nearby lookup. Some entries provide location only; historic or incomplete venues may remain. See `dist/catalogue-world.json` metadata and `dist/catalogue-LICENSE.txt` for the actual snapshot, counts and source licences. Online searches are cached and rate limited; public provider uptime and coverage vary.
- Reference-led layout: full-width timing sensor, GO status banner, mode selection, separate circuit browser, then the selected circuit map and timing setup. Session details are optional/collapsible; catalogue results never obscure the map.
- Custom tracks, circuit and point-to-point timing gates, editable endpoints, crossing direction, up to two sector lines, minimum-lap and accuracy settings.
- RaceBox Mini S notifications using the previously tested parser; phone GPS fallback, source quality and stale-data detection. iPhone requires Bluefy for BLE.
- Circuit laps, route timing, speed-window and fixed-distance acceleration, braking and free recordings. Linear interpolation uses measurement timestamps. GPS gaps / poor accuracy / missed sectors invalidate affected laps or runs.
- IndexedDB checkpoints and interrupted-session recovery; session library, route replay, speed-by-distance comparison, best-lap live delta where a compatible reference exists, JSON / CSV export and JSON session import.
- Explicit synthetic demo: fictional loop, labelled data, 5x playback and separated session labels. Demo does not pretend to be physical measurements.

## Limits

- Browser-local storage only; no cross-device sync, office live timing, engine/CAN integration, calendars, notes, radio, video overlays or leaderboards.
- AiM `.zwd` export was inspected separately and contains binary `.kmb` files. No validated coordinate decoder is integrated; this site does not claim an AiM catalogue.
- Imported / OSM track outlines are not certified timing lines. Users define and confirm finite gates and direction.
- Keep page visible; mobile browsers may suspend GPS / Bluetooth in the background. Optional screen wake lock is requested only during recording. Browser closing can lose samples since the last checkpoint.
- Movement and stopping use 1.5 km/h thresholds, no rollout correction. GPS slope is estimated and not a Dragy validation equivalent.
- Browser checks use simulated GPS. Live hardware must be validated by Fredrick on the deployed site.

## Development

Serve `dist/` using an HTTP server. Run `node --test tests/*.test.mjs`. No build dependencies are required.

## Public assets and attribution

F1DB layout diagrams and race/layout metadata: CC BY 4.0, F1DB contributors, pinned source commit in `dist/f1-tracks.json`. SVGs are sanitized and given a viewBox; see `dist/f1-layouts/LICENSE-F1DB.txt`. Tomislav Bacinger's geographic outlines remain MIT; mapped timing marker coordinates are © OpenStreetMap contributors, ODbL. Sepang's marker location was cross-checked with the FIA 2017 Malaysian media kit circuit map, page 74. Diagram/configuration checks are not survey certification. F1 is a descriptive category, not an affiliation or endorsement.

Inter: https://rsms.me/inter/ (SIL OFL, bundled license). Leaflet 1.9.4: https://leafletjs.com (BSD-2, bundled license). Track centrelines from OpenStreetMap, © OpenStreetMap contributors under ODbL: https://www.openstreetmap.org/copyright. Each track includes its source way URL(s). Map tiles: OSM standard tiles; optional Esri World Imagery with attribution shown. Online discovery: https://photon.komoot.io , public demo terms at https://github.com/komoot/photon#demo-server. Change `SEARCH_PROVIDER` in `dist/catalogue.mjs` to use an owned or contracted service when needed.

## Layout quality corrections

Closed, continuous published circuit layouts take precedence over same-name local OSM fragments. Monaco is replaced with a complete harbor circuit. Pit-lane infrastructure is excluded from the main directory. Partial source networks are explicitly labelled and do not receive a circuit silhouette; they remain viewable as partial map geometry. Closed mapped loops are distinguished from published layouts. User-saved track setups and past recordings remain intact. Source geometry is not a certified racing line or timing-gate definition. See data-tools/LAYOUT-QUALITY-AND-SOURCES.md and the bundled MIT notice.
