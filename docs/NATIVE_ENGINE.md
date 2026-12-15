# Native engine migration — foundation

The first portable kernel is bounded integer ore extraction, with a versioned C ABI and JS reference implementation. CMake builds native tests or an Emscripten ES module. CI builds both and compares outputs. No native binaries are committed; the game still executes JS. No checkpoint layout changes.

Next: fixed-tick production state, deterministic identifiers, explicit random streams, binary boundary design, differential replay tests, performance profiles, then optional WASM activation with a JS fallback. Do not migrate UI/audio/IndexedDB into C++. Establish save import/export and browser smoke tests before changing the default runtime.

Scientific grounding: https://www.nasa.gov/smallsat-institute/sst-soa/in-space_propulsion/ and https://www.nasa.gov/space-technology-mission-directorate/tdm/space-nuclear-propulsion/ describe actual propulsion families. Future simulation will distinguish thrust, specific impulse, power and heat. Fictional transit is separate; it is not physically validated. NASA-linked sector names do not validate fictional ore reserve sizes.
