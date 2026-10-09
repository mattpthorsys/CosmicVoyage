# Test Groups

Tests live under `src/tests` so focused work can run only the relevant domain.

- `core/surface`: planetary surface movement, scan cursor, rover surface interactions.
- `core/ship`: ship operations, terrain vehicle ship menu, ship-as-place panels.
- `core/navigation`: action availability, target/orbit UI, state transitions, scan formatting.
- `core/interface`: reusable UI controls, input handling, help, escape handling, render signatures.
- `core/people`: player, crew, missions, and notice board logic.
- `entities/planetary`: planet physics, temperature, scans, orbits, moons.
- `entities/stellar`: starbase and stellar environment models.
- `generation`: deterministic map/system/noise generation.
- `systems`: cargo and mining behavior.
- `rendering`: buffer, drawing, overlays, nebulae, starfields, visual regressions.
- `utils`: deterministic utilities and distance formatting.

Useful commands:

```bash
npm run test:surface
npm run test:ship
npm run test:navigation
npm run test:planetary
npm run test:rendering
npm run test:run
npm run check
```

The Vitest setup lowers game logging to errors during tests so generation-heavy suites do not bury failures in routine simulation output.

Surface browser verification is separate from Vitest and `npm run check`:

```bash
npm run test:surface:browser
```

It requires a running Vite development server and optional Playwright/browser
tooling. It checks the command menu, city scans, icon atlas, drawing-layer
occlusion and desktop/narrow layouts. See the
[testing guide](../../docs/ai-guide/testing.md#surface-browser-check) for setup,
environment overrides, screenshots and the generated JSON report.
