# G-04a blocker fix result

## Changed files
- `src/simulation/index.ts`
- `test/simulation/index.test.ts`

## What changed
- `buildSimulationContextPack` now enforces actor↔agent binding.
- An actor may build a context pack for a different agent only with an explicit capability: `simulation.context_pack_as_agent.<agent>`.
- Own-agent packs remain allowed without the new override.
- Added targeted tests for:
  - own-agent success,
  - unauthorized cross-agent denial,
  - explicit cross-agent capability override.

## Commands run
- `npm run typecheck` ✅
- `npm test -- test/simulation/index.test.ts` ✅
- `npx prettier --check src/simulation/index.ts test/simulation/index.test.ts` ✅

## Validation output
- Typecheck passed with no errors.
- Simulation test file passed: 7 tests / 7 passed.
- Prettier check passed for both touched files.

## Residual risks
- The cross-agent override is capability-name based and only enforced at the simulation context-pack boundary here.
- Any other future entrypoint that materializes agent-targeted packs should reuse the same actor↔agent authorization pattern.

## Diff summary
Added a hard authorization gate in `src/simulation/index.ts` so `buildSimulationContextPack` no longer lets any `simulation.append_turn` actor read another agent's private memory by passing `--agent <other>`. The test suite now covers the unauthorized denial path, own-agent access, and explicit capability exception.
