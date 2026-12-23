# Browser compatibility

The browser smoke matrix exercises Chromium, Firefox and WebKit on Ubuntu 24.04 using Playwright. It checks startup, IndexedDB checkpoint/resume, expedition selection, network and event panels, and same-version update detection. This is not full gameplay coverage and WebKit on Linux is not the Safari application on macOS/iOS. Chrome, Edge and Brave share Chromium but can differ in privacy controls. Audio requires a user gesture; storage availability depends on browser settings. No cross-browser save synchronization is provided.

The v0.4.0 3D view requires WebGL 2 and prefers `EXT_color_buffer_float`; without it, colour buffers fall back to 8 bits. Without WebGL 2 the game uses the Classic view.

Run locally with Node 22, npm install --no-save --no-package-lock playwright@1.51.1, npx playwright install, a static HTTP server on port 8080, then node tests/browser-smoke.mjs chromium (or firefox/webkit).

The browser CI runner is pinned to Ubuntu 24.04 because Playwright 1.51.1 cannot install dependencies on the Ubuntu 26.04 image used by ubuntu-latest. Upgrade the browser package and runner together after validating all three engines.
