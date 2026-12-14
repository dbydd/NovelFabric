# agent-task timeout stabilization result

## Summary

- 目标聚焦在 `test/cli/agent-task.test.ts`，未修改 `src/agent-runtime/tasks.ts`。
- 结论：`agent-task` 的真实 pi CLI 用例已从普通 `npm test` 默认门禁中改为**显式 opt-in** 运行；普通门禁继续覆盖 task package / output validation / pi-sdk seam / late JSON parsing / semantic import materialization 等稳定路径。
- 当前总账口径应视其为**已完成的 test-side stabilization**，不再把它当成普通门禁 blocker。
- 真实 pi/LLM 覆盖未删除，而是明确保留在两处：
  1. `test/cli/agent-task.test.ts` 中通过 `NOVELFABRIC_RUN_REAL_PI_CLI_TEST=1` 显式启用；
  2. 现有仓库分层 `npm run test:pi-acceptance` 继续承担默认真实 pi/LLM acceptance 责任。

## Changed files

- `test/cli/agent-task.test.ts`

## Diff summary

- 新增 `itRealPiCli`，默认跳过真实 `pi` CLI/provider 测试，仅在 `NOVELFABRIC_RUN_REAL_PI_CLI_TEST=1` 时执行。
- 给该真实用例增加更明确的测试名，直接声明默认真实覆盖迁移到 `npm run test:pi-acceptance` 分层。
- 在 opt-in 真实用例内部把 `NOVELFABRIC_AGENT_RUN_TIMEOUT_MS` 临时提升到 `180000`，并用 `finally` 恢复环境变量，避免污染其他测试。
- 将该用例超时时间提升到 `210000`，只影响显式启用的真实 CLI 覆盖路径。

## Commands

1. `npm test -- test/cli/agent-task.test.ts`
   - 结果：通过（最终为 `9 passed | 1 skipped`）
2. `npm test`
   - latest local verification after follow-up changes: passed (`38 passed | 1 skipped`)
3. `npm run typecheck`
   - 结果：通过
4. `npm run lint`
   - 结果：通过
5. `npx prettier --check test/cli/agent-task.test.ts`
   - 结果：通过（先 write 后复检）
6. 额外证据：重复 3 次 `npm test -- test/cli/agent-task.test.ts`
   - 结果：均通过，但耗时出现波动，符合“真实 CLI/provider 路径不稳定”的判断

## Validation details

- focused test: `test/cli/agent-task.test.ts` 现在在普通门禁下稳定通过；真实 pi CLI 用例默认 skip，不再把外部 provider 波动引入常规单测门禁。
- 普通覆盖仍保留：
  - task package create/inspect/validate
  - pi-sdk runtime seam
  - no-model-output failure path
  - late valid JSON extraction
  - semantic import materialization from agent output
  - schema mismatch / source anchor validation / capability denial
- 真实 pi/LLM 覆盖位置明确：
  - opt-in 单测：`NOVELFABRIC_RUN_REAL_PI_CLI_TEST=1 npm test -- test/cli/agent-task.test.ts`
  - acceptance 分层：`npm run test:pi-acceptance`

## Remaining blockers / risks

- 该测试稳定化本身无剩余 blocker。
- `agent-task` timeout 真实 pi CLI 路径仍可能受外部 provider / CLI 时延波动影响，但这已被收束在 opt-in 与 `test:pi-acceptance` 分层内，不再构成普通 `npm test` 门禁问题。

## Recommended next step

- 后续总账与 handoff 应继续保持这一口径：`agent-task` timeout stabilization 已完成，且不再是普通门禁 blocker；如需再验证真实 pi CLI，仅通过 opt-in 或 `npm run test:pi-acceptance` 执行。
