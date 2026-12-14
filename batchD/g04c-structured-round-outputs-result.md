# G-04c structured round outputs (M4) 结果

## Changed files

- `src/simulation/index.ts`
- `src/swarm/index.ts`
- `test/simulation/index.test.ts`
- `test/cli/simulation-swarm.test.ts`
- `progress.md`

## Diff summary

- 在 `src/simulation/index.ts` 为 `SimulationTurnProposal` / `SimulationTurn` 新增并强制解析 M4 结构化字段：`intent`、`reasoningSummary`、`actions[]`、`consistencyChecks`。
- 保留既有 `summary` / `action` 字段作为 additive compatibility，避免破坏仍依赖旧字段的消费者。
- `appendSimulationTurn()` 现在会把 M4 字段一起落盘到单轮 turn artifact，确保 service / CLI / 落盘路径一致。
- `parseTurnProposal()` 新增对 structured actions 与 consistency checks 的校验：`actions[]` 必须非空，`consistencyChecks[].status` 仅允许 `PASS|WARN|BLOCK`。
- 在 `src/swarm/index.ts` 对齐 task contract 与真实 apply/materialize 路径：
  - `createSwarmTask()` 明确要求输出 structured M4 round result；
  - proposal template 直接包含 `intent` / `reasoningSummary` / `actions[]` / `consistencyChecks`；
  - `validateSwarmOutput()` 新增 placeholder reasoning/actions 检查；
  - `materializeSwarmOutputFromAgentTask()` 优先从 agent task output 读取 structured fields，缺失时仅对部分字段做受控 fallback，同时继续保留 legacy `summary` / `action`。
- 在 `test/simulation/index.test.ts` 与 `test/cli/simulation-swarm.test.ts` 更新 fixture/断言，验证 proposal 与 append 后的 turn 都包含结构化 M4 字段并真实落盘。

## Commands

1. `npm run typecheck`
   - 结果：通过
2. `npm test -- test/simulation/index.test.ts`
   - 结果：通过（1 file, 8 tests）
3. `npm test -- test/cli/simulation-swarm.test.ts`
   - 结果：通过（1 file, 1 test）
4. `npx prettier --check src/simulation/index.ts src/swarm/index.ts test/simulation/index.test.ts test/cli/simulation-swarm.test.ts`
   - 初次结果：失败，提示 `src/swarm/index.ts`、`test/simulation/index.test.ts`、`test/cli/simulation-swarm.test.ts` 需格式化
5. `npx prettier --write src/simulation/index.ts src/swarm/index.ts test/simulation/index.test.ts test/cli/simulation-swarm.test.ts`
   - 结果：已修复格式
6. `npx prettier --check src/simulation/index.ts src/swarm/index.ts test/simulation/index.test.ts test/cli/simulation-swarm.test.ts`
   - 结果：通过

## Validation

- `npm run typecheck`：`tsc -p tsconfig.json --noEmit` 成功完成。
- `npm test -- test/simulation/index.test.ts`：目标 simulation test 全绿，覆盖 structured proposal、append 落盘、session validate 与 context-pack 既有基线。
- `npm test -- test/cli/simulation-swarm.test.ts`：CLI 路径全绿，验证 `swarm task create -> output validate -> output apply -> simulation validate/report` 与 M4 字段共存。
- `npx prettier --check ...`：修复格式后通过。

## Remaining blockers / risks

- `ReportAgent evidence gap` 仍未处理，按 handoff 保持为次级 / P2 follow-up，本刀未扩范围到 `src/report/**`。
- `materializeSwarmOutputFromAgentTask()` 对 agent task output 中缺失的结构化字段仍保留受控 fallback（尤其 `intent` / `reasoningSummary` / `consistencyChecks`），这是为 additive compatibility 服务；若后续要把 M4 变成完全强制输出，可在后续单独 tightening contract。
- 当前未修改 `src/workflow/**` / `src/report/**` / docs / browser acceptance，符合 stop rules。
