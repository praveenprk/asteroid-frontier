# Asteroid Frontier

A space mining and industrial civilisation simulation. Build autonomous fleets, extract finite resources, manufacture spacecraft and expand through physically constrained industrial capacity.

## Play
Open `index.html` in a modern browser. No build or installation required for the current prototype.
Expected GitHub Pages URL: https://praveenprk.github.io/asteroid-frontier/ (requires Pages configuration).

Controls: WASD / arrows to fly, Shift to boost, Space to mine, F to fracture on the resonance beat, Q to scan, E to dock, Escape to undock, mouse wheel to zoom. Panels: X, N, V, J, L, M.

The 3D view needs WebGL 2 and falls back to the original 2D view. Force a mode with `?graphics=auto|high|low|classic`.

## Current baseline
- v0.4: WebGL 2 presentation layer, resonance mining, contracts, discoveries, generative score.
- v0.2: independent mining drones with navigation, extraction, cargo transfer and recharge states.
- v0.1: preserved at `legacy/v0.1/index.html`.
- Current builds are monolithic Canvas prototypes, not the target engine.
- Persistent saves, shipyard, multiple motherships and physically accounted production are not implemented yet.
- Existing prototype progress is in memory; no automatic recovery after closing the page is promised.
- Browser runtime regression tests are outstanding.

## Engineering
See [architecture](docs/ARCHITECTURE.md), [roadmap](docs/ROADMAP.md), and [development rules](AGENTS.md).
Private source repository; no open-source license granted. Publishing Pages exposes browser-delivered assets and code.
