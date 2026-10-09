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

The latest recorded full check on 2026-10-09 passed all 1,400 tests across 182
files, function-documentation and formatting checks, lint, both typechecks and
the production build on Node 20.19.4. This includes the current biology,
observatory, towing, depot, settlement and persistence regressions. Vite's
large-bundle advisory remains nonfatal.

The maintenance verification also built the Docker test image on Node 20.19.4:
clean `npm ci`, both typechecks, all 1,400 tests and the production build passed.
The Docker image does not run documentation, formatting or lint checks; those
passed locally. npm reported development-tooling security advisories during the
fresh install; `npm audit --omit=dev --json` reported zero runtime advisories at
the time of this check. A passing build is not a security guarantee. Tooling
upgrades remain a separate maintenance task; no locked dependency versions
changed here.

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

## Maintenance Verification Queue

Preparation on 2026-10-09 updates Vitest/UI to 4.1.11, Vite to 6.4.4,
ESLint to 9.39.5 and typescript-eslint to 8.71.1. The combined typescript-eslint
package already supplies the parser/plugin used by the flat configuration;
redundant direct entries were removed. Compatible transitive security updates
are in the lockfile. Node 20.19.4 and the locked runtime `rot-js` are unchanged.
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
typechecks, the same 1,400 tests and production build. The remaining checks are:

1. Clean install, `npm run check`, Docker clean-install/type/test/build and the
   existing surface browser check. Investigate Vitest migration failures without
   weakening assertions or changing generated-world fingerprints.
2. Complete local and remote haul browser journeys using actual generated offers:
   confirmation/refusal, coupling, staging, hypersleep/time accounting, deployment,
   escrow, delivered services, save/reload and deferred homebound return. Check
   repeat-operation refusal and normal fuel protection. The manifest-only smoke
   is not evidence for this connected loop.
3. Rerun the biosphere population probe at 150 and 600 systems per catalogue
   across its three seeds and both regions. Report slot-zero discovery separately
   from all slots, then visit a naturally generated slot-zero native world through
   ordinary entry, survey, landing and scanning. Do not inject life or tune its
   probability before measuring the current population.
4. Measure economy guardrails with normal starting resources rather than the
   temporary credit grant. Reuse depot route reports and commerce/research/haul
   tests, distinguish equipment investment from repeatable profit, and leave
   exploration pacing/enjoyment to the player's longer playthrough.
5. Repeat warmed orbital performance measurements and inspect production bundle
   composition before making performance changes. Do not conceal warnings by
   raising thresholds or alter rendering quality to obtain faster numbers.

Streamlined mission guidance and contextual highlighted controls are a later UI
task, outside this maintenance pass.

## Surface Browser Check

Start the Vite development server, then run:

```bash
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
