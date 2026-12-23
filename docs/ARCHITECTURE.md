# Target architecture (proposed)

Keep the existing playable baseline until the replacement passes parity tests. Prefer simple data-oriented composition over a framework-heavy ECS.

```text
index.html                 # current playable entry
legacy/v0.1/index.html
src/
  core/                    # IDs, units, math, seeded RNG
  simulation/              # world, components, systems, fixed tick
  gameplay/                # commands, rules, progression
  rendering/               # Canvas initially; replaceable renderer
  platform/                # clock, input, audio, storage adapters
  persistence/             # schema, validation, migrations
assets/
tests/
  unit/
  integration/
  migration/
  browser/
docs/
.github/workflows/
```

This is a proposed layout, not a claim that these modules exist.

## Implemented presentation layer (v0.4.0)

| Module | Responsibility |
| --- | --- |
| `src/presentation/world3d/world-view.mjs` | Reads live state each frame and builds instance batches, effects, labels. Owns camera smoothing only; never writes simulation data. |
| `src/presentation/world3d/renderer.mjs` | WebGL 2 passes: shadow map, sky, instanced hulls and rocks, additive sprites, bloom, tone mapping. Four quality tiers. |
| `src/presentation/world3d/meshes.mjs`, `palettes.mjs`, `camera.mjs`, `shaders.mjs` | Procedural geometry, per-region skies, pure camera maths, GLSL. No asset files except the UI font. |
| `src/presentation/radar.mjs`, `ui.css` | Radar scope and all styling. |
| `src/platform/ambient-score.mjs` | Generative music on the existing audio context. |
| `src/simulation/resonance.mjs` | Timing layer on player mining. Transient, not saved. Bounded by deposit and free hold. |
| `src/simulation/contracts.mjs` | Seeded supply orders. Saved as optional `contracts`. |
| `src/simulation/discoveries.mjs` | Fixed list of sites with derived positions. Saved as optional `discoveries.found` (stable IDs). |

The simulation still ticks at 30 Hz. The frame loop interpolates between the last two poses. Cosmetic randomness uses `Math.random`, so drawing never advances the saved seed. Auto quality only steps down, and drops to the classic Canvas view if the lowest tier is still too slow. A lost WebGL context also falls back to Classic.

Checkpoint additions in v0.4.0 are optional fields within schema 1; missing fields get defaults and invalid ones reject the load without writing. Before the first write to a world without `discoveries`, the stored checkpoint is copied once to the IndexedDB key `before-0.4.0` and never replaced.

## Boundaries
Strict TypeScript initially. Kernel must run headlessly without browser, rendering, storage, wall clock or network dependencies. Use explicit stable IDs, plain data, numeric units, explicit ownership, command queues and snapshots. Fixed simulation timestep with bounded catch-up; rendering interpolates read-only snapshots. Separate simulation randomness from cosmetic randomness. Document ordering and numeric rounding; floating-point reproducibility across C++/JS is not assumed. Avoid JS-specific object semantics in core contracts. C++/WASM port should preserve behavioral contracts and golden test vectors, not blindly translate syntax.

## Industrial invariants
- Resource transfers debit and credit explicit inventories atomically. Account for waste and destruction; finite deposits cannot go negative.
- Cargo and installed modules contribute to mass; acceleration depends on thrust and total mass. Cargo volume and structural limits constrain expansion.
- Power generation, storage, consumption and heat budgets constrain operations. Use documented approximations for playability.
- Drones occupy hangar slots and require energy, cargo and maintenance. Each drone has a stable identity and independent lifecycle.
- Shipyards consume material, power, capacity and simulation time to refit or build ships. No instantaneous spawning.
- Additional motherships are independent assets, not upgrades to a global counter. Fleet growth is constrained by production, logistics and upkeep; avoid arbitrary exponential unlock costs.
- Economy accounts for external trade as an explicit source/sink.

## Persistence contract (required before expanding progression)
Separate game release version from save schema version. Store world tick, seed/RNG state, stable IDs, ships, drones, inventories, asteroid depletion, facilities, construction queues and progression. Do not serialize transient rendering state.
Use IndexedDB transactions, retained last-known-good checkpoint and validated export/import. Preserve the previous save until migration succeeds. Reject unsupported future schemas without overwriting. Test each supported migration path with fixtures and verify resource totals and stable identities. Keep deployment origin/path stable; browser storage is not a cross-device backup. No offline progression unless explicitly designed and bounded.
