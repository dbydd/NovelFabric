# Progress

- [in-progress] G-04c structured round outputs (M4)
- 已按项目要求阅读 PROJECT.md / PRODUCT_SPEC.md / PRODUCT_SPEC_2.md / CODEX_INFO.md / STATE.md 以及 StorySwarm 相关架构文档与 handoff。
- 已确认前置 G-04a/G-04b 不重开，当前仅收口 G-04c structured agent round outputs。
- 已在 `src/simulation/index.ts` 扩展单轮 proposal/turn 结构：新增 `intent`、`reasoningSummary`、`actions[]`、`consistencyChecks`，并保留 legacy `summary`/`action` 以 additive 兼容。
- 已在 `src/swarm/index.ts` 对齐 task contract、proposal template、validation 与 materialization/apply 路径，使 task 要求与 parser/apply 实际消费字段一致。
- 已更新 `test/simulation/index.test.ts` 与 `test/cli/simulation-swarm.test.ts`，断言 structured round outputs 在 proposal 与落盘 turn 中真实存在。
- 待运行并记录验证：`npm run typecheck`、`npm test -- test/simulation/index.test.ts`、`npm test -- test/cli/simulation-swarm.test.ts`、`npx prettier --check src/simulation/index.ts src/swarm/index.ts test/simulation/index.test.ts test/cli/simulation-swarm.test.ts`。
