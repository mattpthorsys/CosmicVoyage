# Testing Guide

## Test Structure

Tests under `src/tests` mirror gameplay domains:

- `core/interface`
- `core/navigation`
- `core/people`
- `core/ship`
- `core/surface`
- `entities/planetary`
- `entities/stellar`
- `generation`
- `rendering`
- `systems`
- `utils`

## Test Strategy

Prefer, in order:

1. Pure-function unit tests.
2. Direct controller, service, system, or model-builder tests.
3. Entity and deterministic-generation tests.
4. Rendering buffer/signature regression tests.
5. Partial `Game` harnesses only while legacy orchestration remains unextracted.

Do not use `any` merely to reach private implementation. Extract a focused
component or test observable behavior when practical.

## Required Coverage

For gameplay changes, test:

- success;
- expected refusal/failure;
- boundary quantities and empty collections;
- state mutation;
- emitted effect/result payloads;
- determinism where generation is involved.

For UI controllers, test:

- selection clamping;
- scroll offsets;
- section or mode transitions;
- cancel behavior;
- small visible-row counts;
- prepared screen model.

For rendering, test:

- representative visual signatures;
- deterministic output;
- clipping and dimensions;
- colour/glyph distribution where exact snapshots are too brittle.

For Galactic generation, use aggregate tests with scientifically meaningful
tolerances. Cover radial relationships, class frequencies, slot identity,
settlement/depot hard cutoffs, and order independence. Never make a statistical
test depend on exploration order or a mutable shared PRNG.

## Commands

```bash
npm run test:surface
npm run test:ship
npm run test:navigation
npm run test:interface
npm run test:people
npm run test:entities
npm run test:planetary
npm run test:stellar
npm run test:generation
npm run test:systems
npm run test:rendering
npm run test:utils
npm run test:run
```

Full completion gate:

```bash
npm run check
```

## Recorded Verification

The latest recorded full check on 2026-10-09 passed all 1,414 tests across 183
files, function-documentation and formatting checks, lint, both typechecks and
the production build on Node 20.19.4. This includes the current biology,
observatory, towing, depot, settlement and persistence regressions. Vite's
large-bundle advisory remains nonfatal.

The maintenance verification also built the Docker test image on Node 20.19.4:
clean `npm ci`, both typechecks, all 1,400 tests and the production build passed.
The Docker image does not run documentation, formatting or lint checks; those
passed locally. The subsequent tooling update and clean installs reported zero
npm advisories, including development dependencies. Earlier pre-update installs
had development-tooling advisories; those reports do not describe the updated
lockfile. The migration and its verification scope are recorded below.

Browser evidence has a separate scope:

- Surface commands, city scans and the Icon atlas passed the repository browser
  script at 1400x900 and 480x800, with screenshots, canvas-pixel checks, both
  fonts, all-arrow selection, reversible paging and no browser exceptions.
- The biology, microbial and observatory walkthroughs have a recorded successful
  2026-10-04/05 baseline in [Microbial Worlds](../xenobiology-microbial-worlds.md).
- The connected depot workflow has a later recorded desktop/narrow pass in
  [Automated Depots](../automated-depots.md).
- The original haul browser smoke covers Operations and the manifest, not a full
  local/remote contract journey. Keep the [haul playthrough](../heavy-haul-gameplay.md)
  as a separate manual/end-to-end check.
- Later orbital city/atmosphere captures and measured frame times are recorded
  in [Orbital Atmosphere](../orbit-atmosphere.md). Older city timing limits are
  historical baselines, not the current warmed-renderer measurements.

A full unit-suite pass is not a rerun of every browser scenario, a population
frequency measurement or evidence that long-session balance is enjoyable.
Preserve dated historical reports and state exactly which checks a new run covers.

## Maintenance Verification

Preparation on 2026-10-09 updates Vitest/UI to 4.1.11, Vite to 6.4.4,
ESLint to 9.39.5 and typescript-eslint to 8.71.1. The combined typescript-eslint
package already supplies the parser/plugin used by the flat configuration;
redundant direct entries were removed. Compatible transitive security updates
are in the lockfile. Node 20.19.4 and the locked runtime `rot-js` are unchanged.
The package engine declaration and README require Node 20.x (20.19+), 22.x
(22.13+), or 24+; the locked lint dependency `eslint-visitor-keys` 5.0.1 excludes
earlier versions.
Vitest discovery is restricted to `src/tests`, with four maximum workers and
without its removed `minWorkers` setting.

The updated lockfile reports zero npm advisories, including development
dependencies. A clean `npm ci` in an isolated copy installed 190 packages and
reported zero vulnerabilities; the temporary npm 10.9.4 runner worked around
the system npm 9.2 resolver's peer-resolution crash and did not replace global
npm. On 2026-10-09, that isolated updated tree passed `npm run check`: function
documentation, formatting, lint, both typechecks, all 1,400 tests across 182
files and a production build. The existing informational large-bundle warning
remains. This verifies the dependency migration without replacing the packages
used by the live development server. `docker compose --profile test build test`
also completed its own Node 20.19.4 clean install with zero npm advisories,
typechecks, the same 1,400 tests and production build.

On the updated dependency tree, browser checks passed for planetary surface
travel at desktop and narrow sizes (14 captures), depot services and contracts,
the observatory (13 observations, including shipyard purchase and destination
round-trip), and xenobiology (scan, dossier, collection, sale, contracts,
research, pressure equipment and navigation). All reported zero browser errors.
The observatory and xenobiology browser fixtures were updated to include current
save fields and the commerce service expected by production shipyard rows. The
two checks share `scripts/browser_save_import.cjs`. Its passive observer of the
renderer's public scene and buffer methods requires a new renderer instance to
commit the expected scene, together with a new checkpoint in `SESSION_SAVE_KEY`.
Old autosaves, legacy keys and surface-loading frames cannot acknowledge an
import. Pixel assertions still verify drawing after readiness; scene readiness
does not depend on terrain brightness or the presence of visible creatures.
Visible import/startup failures are reported immediately from either application
menu. Install this observer before importing the first game in a disposable page.

The subsequent maintenance audit added 14 regression cases for stale checkpoints,
old renderers, loading/wrong scenes, missing encounters, legacy session keys,
malformed saves and visible startup errors. The updated isolated tree passed
`npm run check` again: all 1,414 tests across 183 files, documentation,
formatting, lint, both typechecks and production build. The observatory and
xenobiology browser walkthroughs were rerun with the shared helper and both
reported zero browser errors, including repeated imports, desktop/narrow
captures and the stunned-contact marker. Every locked dependency's Node engine
range accepts the newly documented minimums (20.19.0, 22.13.0 and 24.0.0), and
the package/lockfile root engine declarations match. These audit changes do not
alter gameplay, generated worlds or installed packages under the existing live
development server.

The biosphere probe was rerun with requests for 150 and 600 catalogue systems,
using three seeds in near-human and remote regions. Sparse projection means the
600 request yielded 705 enterable slot-zero near-region and 1,311 enterable
slot-zero remote-region systems across the three seeds. Seven native inhabited
worlds were found in each region; samples are too small and environmentally selective to
establish a reliable near-versus-frontier discovery curve. The default seed had
no native inhabited slot-zero world in its 180 sampled near-region systems, but
only two bodies met the life-generation eligibility checks. Do not interpret
that limited sample as proof none exists elsewhere in the starting region.
Deterministic probe examples for manual play are `biosphere-probe-b` at
(-59,-133), Omega-2G II (microbial-only), and `biosphere-probe-c` at
(-99,-172), Gamma-551X I (simple multicellular). These are probe seeds, not
claims about the player's current save.

Economy guardrails passed with the intended 1,000-credit normal starting balance.
The game still starts with the temporary 5,000-credit observatory playtest
allowance; the balance tests explicitly override it to 1,000 credits. The
25 ly class-1 and 120 ly class-1/class-3 representative round trips netted
323, 320 and 321 credits respectively, below a 650-credit cargo pod and a
3,600-credit observatory refit. The measurements include funded supply and
survey work, science sales, refuelling, repairs and medical service.

A warmed three-star planetary-city profile on Chrome 143 measured 10.2-11.4 ms
p95 per frame with cities rendered, versus 9.9-11.1 ms without them, at a
120x64 viewport. These are warmed orbital-renderer timings, not whole-application
frame times or a guarantee of sustained 60 Hz gameplay; one frame spiked to
25.8 ms. The built assets contain a single 1.1 MB application chunk
and three approximately 30-59 kB workers, plus fonts and CSS. The existing
bundle-size warning is therefore retained; no thresholds, rendering quality or generated-world
fingerprints were changed.

The heavy-haul integration suite already verifies local, medium and heavy
journeys, exact simulated time, isolated support fuel, normal-fuel protection,
hypersleep requirements, commissioning, persistent services, save/reload and
repeat-operation refusal. A complete local/remote journey through browser input
has not been added; the browser checks cover adjacent mission confirmation and
depot workflows, while the connected haul path remains a useful manual test.
The requested ordinary-play visit to a naturally generated native-life world is
also left to the player, who is testing progressive exploration.

## Travel Browser Checks

Start the Vite development server, then run:

```bash
npm run test:flight:browser
npm run test:surface:browser
```

Playwright and a browser are optional diagnostic dependencies; `npm ci` does
not install them. The default uses a resolvable `playwright` package and its
managed Chromium. An existing tool installation and Chrome can be supplied
without changing the project's dependencies:

```bash
PLAYWRIGHT_MODULE=/absolute/path/to/playwright \
CHROME_PATH=/absolute/path/to/chrome \
COSMIC_URL=http://127.0.0.1:5173/ \
SURFACE_CAPTURE_DIR=/tmp/cosmic-surface-browser \
npm run test:surface:browser
```

`scripts/check_flight_browser.cjs` starts a new voyage, visits the real starting
hub, accepts a survey and restores the tracked mission, destination, receipts
and assistance setting after reloading. It checks visible pixels and layout at
1400, 390 and 320 pixels wide. It uses the same Playwright, Chrome and URL
overrides as the surface check. Set `FLIGHT_CAPTURE_DIR` to override
`/tmp/cosmic-flight-browser`. It then maps a surface site, returns to the
issuer and checks the payment and settlement receipt against the saved terms.

`scripts/check_surface_browser.cjs` imports a genuine starting-colony save
through the application, uses physical keys/clicks, and checks all four arrow
directions, complete command selection, Scan activation/cancellation, disabled
Move skipping, actual city scan identity, modal HUD occlusion, reversible icon
paging, both fonts and desktop/narrow bounds. It writes PNGs and `report.json`
to `SURFACE_CAPTURE_DIR` (default `/tmp/cosmic-surface-browser`). Review the
screenshots as well as the assertions. Source-module imports require a Vite dev
server; this check does not target the production preview bundle.

Browser checks are deliberately separate from `npm run check`. Use a disposable
browser context; they load test saves and do not touch an existing user's tab.

## Deterministic Fixtures

Use fixed descriptive seeds in tests. Avoid current time and uncontrolled
randomness. Fingerprints should include values that represent behavior rather
than incidental object layout.

## Test Comments

Test helper functions are subject to the project commenting standard. Document
non-trivial harness setup and explain unusual fixtures or physical assumptions.
