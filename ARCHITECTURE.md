# Asteroid Frontier — engineering charter

The game must evolve into a large-scale, visually compelling, understandable civilization simulation. Four pillars have equal architectural weight. New features must be evaluated against all four, not only feature count.

| Pillar | Design obligation | Evidence |
| --- | --- | --- |
| Performance | Bound memory, storage and frame costs; avoid unnecessary work; model remote sectors at suitable fidelity. | Frame-time and memory profiling, save-size and write-frequency measurements, large-fleet stress tests. |
| Visual quality | A coherent original visual language with spatially legible stations, ships, construction and industrial activity. | Inspect real rendered scenes at representative zoom levels and viewport sizes. |
| Usability | Prioritize clear status and actionable next steps; progressively disclose advanced controls. | Test common player journeys and understandable failure states without external instructions. |
| Simulation integrity | Keep the authoritative world independent of presentation; preserve resource accounting, state transitions, save compatibility and deterministic behavior where required. | Simulation invariants, persistence and migration tests, browser smoke checks and scenario regressions. |

## Proposed performance budgets

These are targets pending baseline measurement, not claims about today's game:

- Stable 60 FPS on an Apple M1 at representative desktop resolution.
- Compressed checkpoint under 100 KB for the current campaign.
- Scale toward 10,000+ simulated entities, without rendering every distant entity or updating every entity each frame.
- Bounded memory, event-history and checkpoint storage; minimal background CPU use.
- Load visual assets on demand; measure cold and warm startup.

## Release discipline

- Do not trade integrity, usability or visual quality for speed without an explicit, justified decision.
- Prefer state-derived visuals and controls over cosmetic simulation duplicates.
- Preserve compatible saves and recover safely from failed writes; do not silently reset progress.
- Measure performance before and after meaningful optimization. Distinguish targets, fixtures and actual player saves.
- Required automated checks must pass; visual and usability changes also need representative inspection. Do not treat passing tests as proof that every UX or performance target has been met.
