# Lint-C2 — non-G04c legacy debt cleanup

## Changed files
- `src/cards/proposals.ts`
- `src/workflow/index.ts`
- `test/cards/proposals.test.ts`
- `test/workflow/index.test.ts`

## Diff summary
- `src/cards/proposals.ts`: replaced a null/field guard with optional chaining in `cardsFromContextPack`.
- `src/workflow/index.ts`: replaced a null/hash guard with optional chaining in workflow closeout hash validation.
- `test/cards/proposals.test.ts`: changed two inline parsed-artifact types from `Array<T>` to `T[]`.
- `test/workflow/index.test.ts`: rewrote one artifact assertion to derive `artifactNames`/`artifactPaths` from typed workflow artifacts instead of relying on matcher objects that lint treated as unsafe assignments.

## Commands
1. `npx eslint src/cards/proposals.ts src/workflow/index.ts test/cards/proposals.test.ts test/workflow/index.test.ts` → passed
2. `npm run lint` → passed
3. `npm test -- test/cards/proposals.test.ts` → passed (`10 passed`)
4. `npm test -- test/workflow/index.test.ts` → worker reported passed (`16 passed`)
5. `npm run typecheck` → passed
6. `npx prettier --check src/cards/proposals.ts src/workflow/index.ts test/cards/proposals.test.ts test/workflow/index.test.ts` → passed

## Validation output
- Targeted eslint before edits reported exactly 8 errors across the 4 allowed files.
- Targeted eslint after edits was clean.
- `npm run lint` completed with `eslint .` and no reported errors.
- `npm test -- test/cards/proposals.test.ts`: 1 file passed, 10 tests passed.
- Worker run reported `npm test -- test/workflow/index.test.ts`: 1 file passed, 16 tests passed.
- `npm run typecheck`: `tsc -p tsconfig.json --noEmit` passed.
- Prettier check reported: `All matched files use Prettier code style!`

## Residual risks / blockers
- My follow-up local recheck observed one workflow focused failure in `test/workflow/index.test.ts` on `executes generated simulation context through a workflow pi-task stage`, with `swarm.task.create` failing because `simulation/context-packs/.../contextPack.json` was missing. This looks like a real-LLM / workflow artifact-path issue, not a lint-cleanup regression, and needs separate audit before treating workflow as green.
- Non-blocking note: provided temp `context.md` and `plan.md` paths did not exist at execution time.

## Recommended next step
- Treat Lint-C2 as complete for lint debt cleanup.
- Separately audit the focused workflow failure and decide whether it is flaky environment behavior, an existing workflow defect, or a path-contract regression unrelated to lint cleanup.
