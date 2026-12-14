# post-G04c regression sync result

## Changed files
- `test/acceptance/v4-full-usability.contract.test.ts`
- `test/agent-runtime/web-safe-tools.test.ts`

## Commands run
- `npx vitest run test/acceptance/v4-full-usability.contract.test.ts test/agent-runtime/web-safe-tools.test.ts`
  - result: passed
  - 2 test files, 43 tests passed
- `npm run lint`
  - result: failed
  - still reports 29 legacy eslint errors/failures in allowed areas of `src/**` and `test/**`; this pass did not widen scope to `src/**`
- `npm test`
  - result: passed in worker run
  - 38 test files, 298 tests passed
- `npx prettier --check test/acceptance/v4-full-usability.contract.test.ts test/agent-runtime/web-safe-tools.test.ts`
  - result: passed
  - Both matched files use Prettier code style

## Validation output
- `v4-full-usability.contract.test.ts` now asserts:
  - `broader partial real-path advance, not a closure`
  - `kept-workspace hard gate now also exists`
  - `docs/qa/v4-g01-closeout-acceptance-2026-06-16.md`
  - `PARTIAL`
  - `does **not** close G-01`
  - closeout report remains `PARTIAL` and explicitly mentions `browser acceptance is still short of PASS`
- `web-safe-tools.test.ts` now feeds swarm/apply fixtures with M4 structured round schema fields:
  - `intent`
  - `reasoningSummary`
  - `actions[]`
  - `consistencyChecks[]`
  - legacy `summary` / `action` compatibility preserved

## Residual risks / blockers
- `npm run lint` still red across pre-existing `src/**`, `test/**`, and `docs/**` lint issues; this task intentionally stayed within the two allowed test files
- contract test still contains pre-existing legacy acceptance assertions outside the targeted G-01 / G-04c failure points; this sync only aligned the specifically failing acceptance/fixture expectations with current documentation truth
- no `src/**` proof evidence was added for `intent` / `actions[]` / `consistencyChecks[]` since `src/swarm/index.ts` already defined these types/usage; this run does not overlap into `src/**` scope change

## Recommended next step
- If the parent wants full lint green, it must explicitly allow a `src/**` / `test/**` semantic scope that was outside this task.
- Focused regression sync is complete; remaining failures should be handled as separate follow-up work, not by rerunning this same narrow task.
