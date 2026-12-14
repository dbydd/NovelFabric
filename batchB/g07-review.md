## Review
- Correct: `runtime materialize` 现在确实会落盘最小 model-role skeleton；实现写入了 `defaultProvider/defaultModel/defaultThinkingLevel` 以及 `modelDefaults/testModelDefaults`，并保持 `allowGlobalPiConfig: false` 和 Web-safe policy 不变。证据：`src/runtime/config.ts:224-249, 343-389, 556-573`。
- Correct: CLI 口径与实现一致，`runtime materialize` / `extensions` 的描述都明确是 metadata-only / skeleton / placeholder provider。证据：`src/commands/runtime.ts:83-132`。
- Correct: workflow=`generic-writer`、acceptance=`flash-vibe` 的分层与 hard gate/QA 文档一致，且缺失时仍会 hard fail，不会静默回退。证据：`docs/architecture/v4-cli-workspace-harness-plan.md:95-116`、`docs/qa/v4-full-usability-acceptance.md:231-238`、`scripts/pi-model-roles.mjs:1-39`、`scripts/pi-content-acceptance.mjs:214-216`。
- Correct: 文档链路一致，README / QA / STATE / command contract 都明确 `runtime materialize` 只是初始化 skeleton，不提供真实 credentials，也不放宽 runtime policy。证据：`README.md:24-37, 114-128`、`docs/qa/README.md:21-32`、`STATE.md:55-57`、`docs/architecture/v4-cli-command-contract.md:153-167`。
- Correct: 相关测试覆盖了落盘、CLI JSON、角色分层与拒绝条件；验证已通过。证据：`test/runtime/config.test.ts:62-97, 121-129, 177-199`、`test/commands/runtime.test.ts:49-112`、`test/acceptance/pi-content-acceptance-config.test.ts:74-148`；命令结果：`npm run typecheck`、`npm run test:runtime`、`npm test -- test/acceptance/pi-content-acceptance-config.test.ts test/commands/runtime.test.ts test/runtime/config.test.ts`、`npx prettier --check ...` 均通过。

- Fixed: 无。
- Blocker: 无。
- Note: `runtime materialize` 仍使用占位 provider（`replace-with-provider`），真实 provider/credentials 仍需仓外补齐；这与文档一致，但意味着 `test:pi-acceptance` 仍是外部凭据依赖的硬门禁。证据：`src/runtime/config.ts:151-153, 246-250, 386-389`、`docs/qa/v4-full-usability-acceptance.md:231-238`。
- Note: 仓库当前仍有与本次 G-07 无关的已有脏改/未跟踪文件，未见证据显示本次改动扩展到 G-08/G-09 代码面；仅有规划文档并不构成扩展。证据：`git status --short` 与本次变更文件范围。

## Verdict
- overall verdict: 通过收口。
- blockers: 无。
- non-blockers: 见上。
- residual risks: 外部 credentials/真实 LLM 可用性仍需单独满足；`test:pi-acceptance` 未在本次审查中作为必过证明。
- 是否建议进入 G-09: 建议进入。