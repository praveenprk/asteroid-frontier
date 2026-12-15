# Execution plan (proposed)

North star: scientifically grounded industrial civilisation simulator. Keep main playable. This plan supersedes milestone numbering in ROADMAP.md where the two differ; it does not imply implementation.

## v0.3 — Engineering foundation
- Preserve v0.2 mechanics; extract headless strict TypeScript kernel, fixed tick, explicit commands and snapshots, stable IDs, seeded RNG.
- Versioned IndexedDB saves, validated import/export, transactional migration and recovery. Legacy in-memory state cannot be recovered automatically.
- Unit, migration, integration and browser parity tests; CI and stable Pages deployment.
- Gate: supported saves survive upgrades, kernel runs headlessly, existing gameplay passes regression tests.

## v0.4 — Scientific resource model
- Research asteroid taxonomy, mineralogy, assay and extraction. Taxonomy is not a guarantee of composition.
- Model finite deposits, mass/volume, recovery losses and extraction energy. Start with metal-bearing, silicate-rich and hydrated feedstocks.
- Gate: no negative inventory, explicit sources/sinks and measurable extraction.

## v0.5 — Industrial manufacturing
- Research separation, refining, alloy/feedstock processing, machining and assembly. Begin with a small sourced recipe set.
- Onboard processing modules and separate manufacturing yards; queues, throughput, power, heat, waste, storage and imported complex components.
- Gate: input/output mass balance including waste; energy/time accounting; insufficient inputs block jobs; no duplicate outputs.

## v0.6 — Shipyard and fleet
- Timed refit/construction, cargo/structure, mass/thrust, propulsion, reactor, radiator, hangar and maintenance constraints.
- Manufacture independent motherships with stable IDs and independent inventories and drones. No arbitrary exponential unlock costs.
- Gate: construction requires actual components, capacity, power and time; save/load preserves queues and fleet ownership.

## v0.7+ — Distributed industry
- Logistics, specialized fleets, stations, industrial economics, laboratories, and progressively reduced import dependence.
- Advance only after profiling and gameplay validation.

## Research track (parallel)
Record source, publication date, evidence maturity (observed / demonstrated / proposed), applicable conditions, units, ranges, uncertainty, game abstraction and tests for each mechanic. Separate scientific facts from balancing constants. Candidate domains: planetary science, mineralogy, metallurgy, manufacturing, thermodynamics, propulsion, robotics and economics. Do not assume terrestrial processes work unchanged in vacuum or microgravity.

## Immediate work packages
1. Freeze prototype fixtures and verify Pages deployment; establish browser smoke tests.
2. Extract kernel incrementally; no premature ECS/framework or 3D rewrite.
3. Implement save schema v1 and migration/recovery tests before new progression.
4. Research and document a minimal three-feedstock resource model and a few production recipes in parallel.
5. Integrate first complete mining-to-component loop behind tested contracts.
6. Implement shipyard and fleet construction on the same production model.

Definition of done: focused PR, relevant tests, documented assumptions and limitations, no silent progress loss, playable main. C++ portability is a design constraint, not a claim of cross-language numerical determinism. Prefer evidence and measurable gameplay over feature count.
