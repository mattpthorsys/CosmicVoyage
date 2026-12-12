# Cosmic Voyage

Cosmic Voyage is a browser-based TypeScript space exploration game inspired by Starflight 1 and 2, with a sparse CGA terminal style. It is built around procedural astronomy, quiet instrument panels, and the feeling of travelling through a very large and mostly indifferent universe.

The project is under active development. Systems are playable, but mechanics, balance, screens, and data models are still evolving.

## Current Game

You command a small fusion-powered vessel through several scales of space:

- Interstellar travel on a one-light-year grid through a top-down deterministic Milky Way model with measured spiral-arm geometry, location-dependent stellar populations, clusters, nebulae, brown dwarfs, rare deep-space phenomena, free planetary-mass objects, and subtle overlay instrumentation.
- Planetary system travel with generated stars, binaries/trinaries, planets, moons, starbases, orbital paths, target selection, approach assist, zoom, and bottom command menus.
- Orbital operations around planets, including a rotating globe with multi-star illumination and atmospheric scattering, a brief scan summary, paused planetary dossier, moon selection, landing-map cursor, and coordinate-based landing.
- Planet surface travel using a terrain vehicle with fuel, cargo, mining, surface scan cursor, map view, crew status, and return-to-ship navigation. Scans identify settlement structures at the reticle; the coloured Icon atlas explains city, terrain, rover and creature markers.
- Decorative colony cities: urban districts, sealed habitats and industrial sites share locations between orbital night lights, landing maps and surface travel. These are visual settlements, not visitable city interiors. See [the planetary city guide](docs/planetary-cities.md).
- Xenobiological habitat expeditions with related procedural species, progressive observation/analysis, variable-power stun weapons, sampling, live capture, stasis upgrades and a shared-demand research exchange. Worlds can support microbial-only communities or more complex life; managed colony biospheres provide a familiar first expedition. See [the xenobiology guide](docs/xenobiology.md) and [microbial worlds](docs/xenobiology-microbial-worlds.md).
- Mission and science journals with destination coordinates, habitat landing shortcuts, acquired dossiers, matching-species highlights and claimable-contract status.
- A purchasable observatory for nearby-star catalogues, combined biosignature/technosignature/host filters, deliberate spectral observations and navigation marks. Remote signals are evidence, not automatic confirmation of life. See [the observatory guide](docs/observatory.md).
- Starbase operations with section menus, scrollable tables, manual buy/sell and auto-trade, specimen sales, refuelling, notices, contracts, shipyard equipment, crew hiring and training. Staffed shipyards provide itemised [repair quotes](docs/shipyard-repairs.md).
- Heavy-haul contracts with external tow mass, drive/coupler requirements, contractor support fuel, crew hypersleep, instant calendar advancement, persistent buoy/depot deployment and optional homebound travel. See [the heavy-haul guide](docs/heavy-haul-gameplay.md).
- Uncrewed frontier depots with finite-stock repairs, reactor loading, robotic medical care, bounded resource extraction, supply/survey contracts, astrometric exchange and nearby broadcasts. They do not offer full staffed-port services. See [the automated depot guide](docs/automated-depots.md).
- Ship operations for cargo, crew, ship status, jettison prompts, mission/science access, observatory, communications, haul manifests, deferred homebound travel and the ship-as-place compartment view.

The game favours deterministic procedural generation. Given the same seed and coordinates, stars, systems, planet properties, surfaces, resources and settlement layouts should remain stable rather than changing with scan or travel order. Market stocks, encounters, contracts, deployed infrastructure and scientific records are mutable campaign progress and are saved separately.

## Scientific Simulation

The simulation aims for plausible science rather than arcade space fantasy:

- Star generation includes main sequence stars, binary/trinary systems, brown dwarfs, rare neutron stars and black holes, and rare starless/local-frame objects.
- Stellar density, class, age, metallicity, gas, dust, clusters, and nebula likelihood respond to thin/thick disk, bar, halo, spiral-arm, and galactocentric position.
- Human settlement is centred on the Solar neighbourhood, with complete and partial terraforming fading through a 4,500-light-year frontier and uncrewed logistics reaching 12,000 light-years.
- Terraformed colonies are placed inside conservative stellar habitable zones, carry seas or substantial lakes, and show restrained managed vegetation around low coastal terrain.
- The nearest star to a new voyage is a guaranteed G2V colony hub with a starbase; terraformed worlds receive human names and are marked in automatic navigation.
- Planet frequencies, types, moon counts, orbital velocities, densities, gravities, temperatures, axial tilt, tidal locking, and tidal heating are modelled from simplified astrophysical rules.
- Planet classes include rocky, molten, lunar, oceanic, frozen, gas giant, ice giant, Hycean, greenhouse, carbon-rich, chthonian, cryovolcanic, and dwarf ice worlds.
- Atmosphere, hydrosphere, lithosphere, temperature range, greenhouse effect, albedo, core heat, tidal flexing, and age all feed into scan descriptions and surface generation.
- Surfaces use type-aware terrain generation: bands and turbulence for giants, craters where erosion permits, ice fractures, cryovolcanic domes, carbon dunes, volcanic rifts, oceanic ridges, and specialist palettes.
- Nebula rendering is restrained and astronomical: emission, reflection, dark cloud, planetary, and remnant structures blend softly into black space.
- Resources are biased by planetary type, stellar metallicity, volatile availability, and realistic element associations. Deuterium can be mined in plausible locations; helium-3 is primarily purchased at starbases.

## Interface

Cosmic Voyage is keyboard-first. The blue command strip adapts to the screen
and keeps the current selection visible. Cyan is your selection. A green
`*` briefly pulses on a suggested action without changing your selection.
Press `.` or choose **More** for all commands on the current screen, including
the reasons unavailable actions are blocked.

Common controls:

- `Arrow keys`: move ship, cursor, menu selection, or terrain vehicle depending on mode.
- `Numpad 1/3/7/9`: diagonal interstellar movement with NumLock off.
- `Enter`: use the displayed contact action in flight or confirm the selected command.
- `Space`: switch between flight or rover movement and command selection.
- `Esc`: cancel menus, popups, targeting, orbit, or command movement where applicable.
- `Tab`: cycle targets or move focus without activating a command.
- `Shift`: fine travel control; `Ctrl`: boosted hyperspace drift.
- `?`: pause for context-sensitive help. Scroll with arrows or Page Up/Down; `Esc` returns.
- `o`: Ship Operations. Ship Log holds the last 40 receipts, newest first.
- `j`: Mission Journal. With multiple contracts, choose a row and press Enter for details.
- `x`: science log, acquired species dossiers and recorded habitats.
- `f`: observatory; detailed spectroscopy requires an installed Observatory Suite.
- `h`: communications and retained depot reports.
- `n`: navigation target menu in a system; navigate to the selected contract in the journal.
- `s`: scan or observe current space contact.
- `v`: surface scan.
- `m`: mine on the surface.
- `l`: orbit, dock, launch, or depart where context allows.
- `a`: approach selected target automatically.
- `Backspace`: leave a system once sufficiently far from its stars.
- `=` / `-`: zoom system view.
- `g`: open the top-down Galaxy map; arrows pan, `+/-` zoom, and `Home` recentres.
- `F3`: performance profiler.
- `F10`: pause, save or change assistance. Guided adds first-flight prompts,
  Standard keeps contextual and tracked mission cues, and Classic leaves guidance
  to the player. This setting is saved with the voyage.

In orbit, `d` opens the paused planetary dossier, `u` opens the settlement
directory, and `b` cycles biological habitat landing sites. If terrain is
still loading, wait for the landing cursor, then press Enter to land. Dossiers use
Up/Down and Page Up/Page Down to scroll; Escape returns to the previous view.
In a habitat, `d` instead opens the selected organism's dossier and `i` opens
rover cargo. Field controls are detailed in the xenobiology guide.

Animated terminal readouts write out rapidly with a cursor. A first keypress
during the reveal finishes the text without also selecting or confirming an action.

For playtesting, hold `Shift` and press `K`, `Y`, then `R` (within three seconds
between letters) to add 10,000 credits. Repeat for additional funds. It works
in active gameplay and in-game menus, but not the title screen or F10 pause
menu. Added credits are saved normally; the letters do not fire or refuel.

Travel commands (including those in More):

- Interstellar: Move, Scan, Operations, Observatory, Comms, Observe, Missions and Science log, with a green Enter System button when available.
- Planetary: Move, Scan, Operations, Observe, Targets, Comms, Missions and Science log, with a green Orbit/Dock/Leave button when available.
- Surface rover: Map, Move, Cargo, Operations, Mine, Scan, Icon, Comms, Life, Missions and Science log. Embark appears at the parked ship; Repair rover appears there when needed. `B` investigates nearby habitats with a deployed rover.

The blue command bar is the single surface action menu. When the rover is
stopped, arrows select enabled actions and Enter activates the highlight.
Choose Move to drive; Escape stops driving. Icon opens a scrollable atlas:
Up/Down inspect entries, Page Up/Page Down page, and Escape closes it.

Mission acceptance uses a paused Yes/No confirmation. Heavy-haul arrival and
delivery receipts stay visible until acknowledged. Long voyages advance the
in-game calendar without requiring real-time waiting.

### First Contract

1. From a new voyage, tap Right to reach the starting system. Press Enter.
2. Press `n`, choose the starbase and press Enter to approach. When Dock appears, press Enter.
3. Open Missions from Overview. Pick a local survey and confirm with `y`.
4. Use `j` to inspect the objectives. The first job is tracked automatically;
   `t` toggles tracking for the selected job. Close the journal and press `l` to depart.
5. In system travel, open `j` and use `n` to approach the outstanding objective.
   In hyperspace the same command marks a destination; in orbit it can position
   the landing cursor for a recorded habitat. Use `b` to cycle multiple sites.
   Tracking (JOB) and a navigation mark (DEST) are separate.
6. Enter orbit for the orbital survey. For a mapping objective, land, select
   Terrain Vehicle and disembark, then use `v` and Enter to scan a surface site.
   When the job reads **CLAIMABLE**, return to the issuer's Missions board
   to collect payment. Selling cargo or specimens is not a mission hand-in.

## Saving Progress

The title screen can continue the current tab session, load a persistent browser
save, import a JSON save file, or start a new voyage.

During play, `F10` opens the game menu. It provides:

- automatic/session checkpoints stored in `sessionStorage`;
- explicit browser saves stored in `localStorage`;
- portable JSON export and import;
- return-to-title and new-game controls.

Session checkpoints are updated periodically, when the tab is hidden, and on
major location transitions. Generated universe data is reconstructed from the
saved seed while player progress and mutable world changes are restored.

Starbase screens use arrows, Page Up/Page Down, Left/Right section changes, Enter to use a row, Escape to back out to Overview and `l` to depart.

## Visual Style

The visual style is documented in [STYLE_GUIDE.md](STYLE_GUIDE.md). In short:

- black space baseline;
- CGA-era square-grid typography;
- restrained cyan, green, amber, and red signal colours;
- dim overlays and instrument-like panels;
- minimal animation used for scanning, cursor focus, orbital rotation, and starbase indicators.

## Project Structure

Key folders:

- `src/core`: game loop, state transitions, input handling, command menus, ship/crew/orbit/starbase UI models, missions, and high-level gameplay orchestration.
- `src/entities`: generated stars, planets, systems, starbases, planetary physics, atmosphere, temperature, resources, settlements, biology and surface generation.
- `src/generation`: deterministic PRNG/noise, Milky Way structure, stellar populations, and system data generation.
- `src/rendering`: canvas grid renderer, scene renderer, overlays, nebulae, starfields, status bars, and command strip rendering.
- `src/systems`: cargo, mining, movement, habitat encounters and biological specimen handling.
- `src/constants`: focused physical/visual constants and shared city/rover artwork.
- `src/tests`: Vitest suites grouped by gameplay domain.
- `src/assets/fonts`: CGA and DOS-style bitmap fonts used by the renderer.
- `scripts` / `tools`: browser checks, visual captures, profiling and diagnostic previews.
- `docs`: gameplay guides, scientific audits, implementation plans and contributor guidance.

See [ARCHITECTURE.md](ARCHITECTURE.md) for a chart-style overview of how the code works.

AI agents and contributors should use
[docs/ai-guide/README.md](docs/ai-guide/README.md) as the centralized
development guide. It covers architecture, code ownership, commenting
standards, change workflows, determinism, testing, game design, and visual
style.

## Requirements

- Node.js 20.x (20.19+), 22.x (22.13+), or 24+
- npm 9.8.0 or newer
- A browser with Canvas 2D and Web Worker support

Volta metadata in `package.json` and the Docker build default both pin Node
20.19.4, the runtime used for the latest local checks. npm is not pinned by Volta.

## Setup

```bash
npm ci
```

This installs the versions recorded in `package-lock.json`.

## Run

```bash
npm run dev
```

Open the local Vite URL shown in the terminal, usually `http://localhost:5173`.

## Docker

Docker support is provided for reproducible development, testing, and production builds.

Run the Vite development server in a container:

```bash
docker compose up dev
```

Open `http://localhost:5173`.

Build the test image, which runs type checks, the full Vitest suite and the
production build:

```bash
docker compose --profile test build test
```

Build and serve the production bundle:

```bash
docker compose --profile prod up --build app
```

Open `http://localhost:8080`.

The Docker setup is limited to packaging and repeatable execution. Procedural
generation runs in the browser, with workers for bounded hyperspace surveys,
nebula preparation and surface generation. The Docker test image does not run
the additional documentation, formatting and lint checks in `npm run check`.

## Build

```bash
npm run build
```

To preview the production build:

```bash
npm run preview
```

## Tests

Run the complete verification pipeline:

```bash
npm run check
```

This checks function documentation, formatting, lint, application and test
types, the full Vitest suite and the production build. Vite's existing
large-bundle advisory is nonfatal.

Run the full suite:

```bash
npm run test:run
```

Useful focused groups:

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
```

The test grouping is described in [src/tests/README.md](src/tests/README.md).
Rendering tests include deterministic visual signatures, drawing/layering
checks and multiple terminal sizes. Browser checks and orbital/map capture
tools provide additional visual verification; their entry points and scenarios
are documented in the feature guides and [orbital diagnostics](docs/orbit-surface-diagnostics.md).

With Vite running and Playwright/browser tooling available, run
`npm run test:flight:browser` for the first voyage, assistance, help, docking,
contract acceptance and saved navigation. Use `npm run test:surface:browser`
to check surface command navigation, city scans
and the Icon atlas at desktop and narrow widths. Setup, environment overrides,
output paths and the scope of recorded verification are documented in the
[testing guide](docs/ai-guide/testing.md).

## Development Notes

- `src/config.ts` contains tuning values, key bindings, travel scales, terrain vehicle limits, and procedural generation constants.
- `src/constants.ts` contains the broad astronomy, atmosphere, planet and goods catalogues; `src/constants/` holds focused physical/visual constants and shared surface artwork.
- `GameStateManager` owns mode transitions between hyperspace, system, orbit, planet, and starbase.
- `Game` coordinates the loop, current UI mode, contextual actions, command bars, popups, surface vehicle state, starbase rows, and renderer calls.
- Focused controllers and services own observatory evidence, mission/science records, biology, towing, depot services, infrastructure persistence and reusable terminal interactions; add new rules there rather than growing `Game`.
- `SystemDataGenerator` keeps interstellar generation deterministic and caches system/contact properties.
- `ScreenBuffer` stages character cells and supports sub-cell scaled glyphs for high-detail orbital and map views.
- `SceneRenderer` draws the major game screens; `RendererFacade` connects renderer updates to game events and DOM status/command bars.
- Thick CGA text is used for headings and keys; thin terminal text is used for descriptions, dossiers and telemetry. Renderers consume prepared models and must not reroll world data.

## Status

Cosmic Voyage is playable but unfinished. The codebase currently emphasizes deterministic generation, scientific plausibility, readable terminal UI, and test coverage for systems that have recently been made more complex.
