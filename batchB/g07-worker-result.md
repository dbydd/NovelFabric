Implemented Batch B G-07：让 `runtime materialize` 与 model-role skeleton / QA 文档口径最小一致化。
Changed files: `src/runtime/config.ts`, `src/commands/runtime.ts`, `src/agent-runtime/tasks.ts`, `scripts/pi-content-acceptance.mjs`, `scripts/pi-sdk-acceptance.mjs`, `test/runtime/config.test.ts`, `test/commands/runtime.test.ts`, `test/acceptance/pi-content-acceptance-config.test.ts`, `README.md`, `docs/qa/README.md`, `docs/qa/v4-full-usability-acceptance.md`, `STATE.md`, `docs/architecture/v4-cli-command-contract.md`, `docs/architecture/v4-cli-workspace-harness-plan.md`.
Validation: `npm run typecheck` 通过；`npm run test:runtime` 通过（3 files / 22 tests）；`npm test -- test/acceptance/pi-content-acceptance-config.test.ts test/commands/runtime.test.ts test/runtime/config.test.ts` 通过（3 files / 20 tests）；`npx prettier --check ...` 通过；`npm run build` 通过；`npm run lint` 失败，但失败项来自未改动文件 `test/knowledge/index.test.ts:18` 的既有 `@typescript-eslint/consistent-type-imports` 问题，不是本次 G-07 引入。
Open risks/questions: 根仓当前存在与本任务无关的既有脏改；`npm run lint` 仍被仓内既有 unrelated lint 问题阻塞，因此本次只能提供 G-07 相关定向验证与 typecheck/build/runtime tests 证据。
Recommended next step: 由上层在独立提交面吸收本次 G-07 变更，并另行处理仓内既有 lint debt 后再跑完整 repo lint gate。

## Diff summary
- `runtime materialize` 现在会在首次物化时写出最小 model-role skeleton：workflow=`generic-writer`、acceptance=`flash-vibe`、thinking=`medium`、provider=`replace-with-provider`；不写真实 credentials，不放宽 `allowGlobalPiConfig: false`。
- `runtime materialize --json` 返回新增 `roleSkeletonTemplate`、`initializationState`、`nextSteps`，明确说明：需要后续替换 provider/credentials；extension 仍是 metadata-only；host-injected tools 边界未变。
- CLI/acceptance 提示文案、README、QA、STATE、architecture 口径同步说明“materialize 会做什么/不会做什么”。
- 测试补充覆盖：runtime skeleton 落盘、CLI JSON 返回、workflow/acceptance 分层与 hard acceptance role resolver 一致、existing settings 不被覆写。

## Commands run
1. `npm run typecheck` — passed
2. `npm run test:runtime` — passed
3. `npm test -- test/acceptance/pi-content-acceptance-config.test.ts test/commands/runtime.test.ts test/runtime/config.test.ts` — passed
4. `npx prettier --check README.md docs/qa/README.md docs/qa/v4-full-usability-acceptance.md STATE.md src/runtime/config.ts src/commands/runtime.ts test/runtime/config.test.ts test/commands/runtime.test.ts test/acceptance/pi-content-acceptance-config.test.ts docs/architecture/v4-cli-command-contract.md docs/architecture/v4-cli-workspace-harness-plan.md src/agent-runtime/tasks.ts scripts/pi-content-acceptance.mjs scripts/pi-sdk-acceptance.mjs` — initially failed on `test/commands/runtime.test.ts`, then passed after formatting
5. `npm run build` — passed
6. `npm run lint` — failed on pre-existing unrelated file `test/knowledge/index.test.ts:18`
