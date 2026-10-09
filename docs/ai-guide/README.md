# Cosmic Voyage AI Development Guide

This directory is the central technical guide for AI agents and human
contributors changing Cosmic Voyage. Read this file first, then load only the
documents relevant to the task.

## Required Reading By Task

| Task                                        | Read                                                                                                                                   |
| ------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Any code change                             | [project-overview.md](project-overview.md), [code-style.md](code-style.md), [change-workflow.md](change-workflow.md)                   |
| Core gameplay or state                      | [architecture.md](architecture.md), [gameplay-and-state.md](gameplay-and-state.md)                                                     |
| Procedural generation                       | [determinism-and-generation.md](determinism-and-generation.md), [galaxy-generation.md](galaxy-generation.md), [testing.md](testing.md) |
| Galaxy, stars, settlements, or terraforming | [galaxy-generation.md](galaxy-generation.md), [game-design.md](game-design.md)                                                         |
| Rendering or UI                             | [rendering-and-ui.md](rendering-and-ui.md), [visual-style.md](visual-style.md)                                                         |
| Game design or content                      | [game-design.md](game-design.md), [visual-style.md](visual-style.md)                                                                   |
| Tests or regression fixes                   | [testing.md](testing.md), [change-workflow.md](change-workflow.md)                                                                     |
| Finding code ownership                      | [code-map.md](code-map.md)                                                                                                             |

## Non-Negotiable Rules

1. Preserve deterministic generation. The same seed and stable inputs must
   produce the same world regardless of render timing, scan order, or menu use.
2. Every function and method must have a nearby documentation comment that
   describes what it does. Add or improve these comments whenever a function is
   created or modified.
3. Difficult logic must also contain inline comments explaining invariants,
   non-obvious formulas, ordering constraints, or reasons for unusual code.
4. Comments must explain purpose and reasoning. Do not narrate obvious syntax.
5. Renderers draw prepared models; they should not decide gameplay outcomes.
6. New feature logic should live in focused controllers, services, systems, or
   model builders rather than making `Game` larger.
7. Use typed commands, events, and discriminated unions instead of arbitrary
   strings or `any`.
8. Add focused tests for changed behavior and run `npm run check` before
   considering broad work complete.
9. Preserve the sparse CGA terminal visual identity and scientific tone.
10. Do not silently change generated-world outputs. Treat those changes as
    migrations and update deterministic fingerprints intentionally.
11. Treat darkness, empty space, restrained motion, and gradual revelation as
    deliberate parts of the game's mood rather than gaps to fill.
12. Astronomical credibility is part of the visual style. Calculate projection,
    phases, lighting, occultation, and motion instead of arranging them by eye.
13. Galactic location is a first-order generation input. Do not replace the
    Milky Way model with uniform density, independent star types, or age-only
    metallicity.

## Source Of Truth

The code is authoritative when documentation and implementation disagree.
Update this guide in the same change whenever architecture, ownership, commands,
visual conventions, or verification steps change.

The older root documents remain useful summaries:

- [`README.md`](../../README.md)
- [`ARCHITECTURE.md`](../../ARCHITECTURE.md)
- [`STYLE_GUIDE.md`](../../STYLE_GUIDE.md)
- [`src/tests/README.md`](../../src/tests/README.md)

This directory should be treated as the consolidated operational guide.

## Feature Planning

The bounded xenobiology first version is implemented. Start with the
[current xenobiology guide](../xenobiology.md) for controls, ownership, limits and
verification. The planning documents preserve its design rationale:

- [Xenobiology first-version implementation plan](../plans/xenobiology-first-version.md):
  bounded encounters, procedural biology, scanning, specimen logistics, research
  demand, and programming milestones.
- [Xenobiology expansion roadmap](../plans/xenobiology-expansion-roadmap.md):
  exploratory extensions and prerequisites beyond the first playable version.
- [Heavy-haul first-version implementation plan](../plans/heavy-haul-first-version.md):
  towing contracts, crew hypersleep, contractor support fuel, persistent
  buoy/depot deployment and staged programming/verification milestones.
  These systems are implemented and are dependencies of the depot playthrough.
- [Heavy-haul foundations](../heavy-haul-foundations.md): M0-M5 module boundaries,
  equipment/quote calibration, persistence work and dated verification baselines.
- [Automated frontier-depot implementation plan](../plans/automated-depots-first-version.md):
  resource-limited robotic services, medical care, bounded extraction, supply/survey
  jobs, chart exchange, broadcasts, persistence and staged verification. M0-M7
  are verified (1,273 tests and desktop/narrow browser checks), including the
  connected loop, measured route economics and actual orbital-survey browser flow.
- [Automated depot guide](../automated-depots.md): current finite-stock repairs,
  reactor loading, robotic treatment, service controls, save ownership and the
  astrometric exchange, H/Operations communications, personal playthrough and
  reproducible M7 route-balance/verification commands.
- [Planetary cities first-version implementation plan](../plans/planetary-cities-first-version.md):
  decorative colony settlements, shared orbital/map/surface locations,
  restrained night lights and staged visual verification. M0-M5 have been
  reviewed; later orbital atmosphere performance results are recorded separately.
- [Planetary city foundations](../planetary-cities.md): current generation ownership,
  placement/art budgets, baseline fixtures and verification commands.

The [testing guide](testing.md#recorded-verification) separates the latest full
automated check from dated browser results and remaining manual playthroughs.
It also documents the repeatable surface-menu/city-scan/Icon browser check.
