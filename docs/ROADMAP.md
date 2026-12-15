# Roadmap

| Milestone | Scope | Status |
| --- | --- | --- |
| v0.1 | Prospecting, docking, trade | Archived prototype |
| v0.2 | Autonomous drone lifecycle | Current prototype |
| v0.3 | Modular kernel, save compatibility, regression tests | Proposed |
| v0.4 | Shipyard, cargo modules, mass/thrust, power and timed refits | Proposed |
| v0.5 | Manufacture and operate multiple independent motherships | Proposed |
| v0.6 | Refineries, haulers, distributed logistics, upkeep | Proposed |

Acceptance gates: maintain playable baseline; migration tests for supported saves; resource accounting tests; deterministic replay within supported runtime; browser smoke tests; performance measurements on representative hardware. No simulated progress claims without implemented mechanics. 3D and native C++ are later presentation/platform work, not prerequisites for a sound simulation.

GitHub Pages: deploy main root initially, later deploy tested build output through Actions. Keep repository private; published site is public unless an eligible private-site access-control configuration is used. Do not publish secrets or private data.
