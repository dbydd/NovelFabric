# Route A1 test-compat patch result

## changed files
- `test/cards/proposals.test.ts`
- `batchD/g01-route-a1-test-compat-result.md` (this report file, created per task requirement)

## commands
1. `npx vitest run test/cards/proposals.test.ts`
   - result: passed
   - summary: `Test Files 1 passed`, `Tests 9 passed (9)`
2. `npx prettier --check test/cards/proposals.test.ts`
   - first result: failed
   - summary: Prettier reported formatting issues in `test/cards/proposals.test.ts`
3. `npx prettier --write test/cards/proposals.test.ts`
   - result: passed
   - summary: reformatted the edited test file only
4. `npx vitest run test/cards/proposals.test.ts`
   - result: passed
   - summary: `Test Files 1 passed`, `Tests 9 passed (9)` after formatting
5. `npx prettier --check test/cards/proposals.test.ts`
   - result: passed
   - summary: `All matched files use Prettier code style!`
6. `git diff -- test/cards/proposals.test.ts`
   - result: passed
   - summary: confirmed the test-only patch contents
7. `git status --short`
   - result: passed
   - summary: repository already had many pre-existing modifications; this task only edited `test/cards/proposals.test.ts` and created this report file

## validation
- Added `knowledge.query` to the shared `beforeEach` capability manifest so the first test can call `buildContextPack(...)` without `capability_denied`.
- Updated the scaffold-shell assertion to parse the proposal JSON artifact and assert against `artifact.cards[0].content`, matching the real persisted structure while preserving semantic checks for:
  - `- status: proposal-shell`
  - `- semantic_owner: agent-or-user-followup`
  - `## Proposed Semantic Fill`
  - `scaffold shell, not a semantic closeout card`
  - absence of `Source Card`
- Validation command outcome:
  - `npx vitest run test/cards/proposals.test.ts`: passed
  - `npx prettier --check test/cards/proposals.test.ts`: passed

## remaining blockers
- None for the requested Route A1 scope.
- Note: `git status --short` shows many unrelated pre-existing modified/untracked files in the working tree; they were not changed by this patch except for the required report file above.
