# Engineering rules

Read README and docs/ARCHITECTURE.md before changes.
- Keep PRs focused and reviewable. Preserve playable main.
- No new dependency without a concrete need.
- Keep simulation independent of renderer and browser APIs; prefer plain data and explicit interfaces.
- Add tests for behavior, invariants, edge cases and save migration.
- Never silently reset, discard or overwrite incompatible saves.
- Preserve stable IDs and document schema changes.
- Measure performance before optimizing; bound per-tick work.
- Report actual test results and known limitations. Do not claim runtime verification from syntax checks.
- Do not change repository visibility or publish credentials.
