# G-01 cards substantive closeout evidence handoff

## 当前状态（2026-06-16 最新）

已完成并验证：

- Route B：QA/contract/acceptance report 已明确 `code-green-but-not-closed`
- Route A1：`cards.propose` 已从 deterministic semantic closeout 产物降格为 scaffold / proposal shell
- Route A2：`memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches` 已有 real-path workflow closeout evidence

最新 focused gates：

- `npx vitest run test/cards/proposals.test.ts`：PASS（10/10）
- `npm run typecheck`：PASS
- `npm test -- test/workflow/index.test.ts`：PASS（16/16）
- 相关 prettier：PASS

## 当前定位更新

这条线对应的 substantive cards closeout evidence 已经形成新的代码侧正向证据，因此它不应再被当作当前**主要** blocker。

G-01 当前仍不能 closeout，但剩余 blocker 已收窄为：

1. **PASS 级 real-path acceptance/archive closeout evidence 仍未补齐**
2. **正式 acceptance report 仍需用最新 run 证据刷新**

## 当前 cards 侧的真实状态

- Route A1 已经修掉了“`cards.propose` 仍是 deterministic semantic closeout claim”这个旧 blocker；
- 后续 cards substantive 线已把 current green path 从 earlier scaffold/world-only 弱证据推进到更强的 partial real-path completeness；
- 因此现在需要的不是继续把 cards 当作主要缺口，而是把这条线的结果反映到 QA/acceptance/closeout 文档里。

## 本任务目标（已完成后的后续语义）

这条线现在承担的作用是：

> **为 G-01 文档刷新提供依据：cards 侧已不再只是 scaffold shell，而是已有更强的 partial real-path completeness evidence。**

## 允许修改范围（建议最小化）

优先只在以下范围内工作：

- `src/cards/proposals.ts`
- `src/workflow/index.ts`（仅当 workflow evidence 串接必须同步）
- `test/cards/proposals.test.ts`
- `test/workflow/index.test.ts`

如 absolutely necessary，再扩一个与 cards proposal/apply directly related 的现有服务文件；否则不要扩。

## 禁止事项

- 不修改 `docs/**`
- 不修改 `test/acceptance/**`
- 不修改 `test/e2e/**`
- 不回退 Route A1 scaffold/proposal shell 语义
- 不把任务扩成完整 cards 系统重做
- 不引入新的 browser / external-swarm / report 功能

## 倾向的实现方向

不要追求“重新 deterministic 生成所有 cards”。更合理的方向是二选一：

### 方向 A：proposal shell + substantive follow-up evidence

- 保留 scaffold shell 语义；
- 但在 workflow 绿色主路径中，让 cards 进一步获得 substantive content evidence；
- 例如通过受控 proposal/apply 后续步骤，或通过现有 artifacts 证明 card content 已超出 shell。

### 方向 B：workflow 正向测试扩到更多 canonical cards

- 当前正向 green path 不应只证明 `cards/world`；
- 至少让 `cards/characters` / `cards/rules` / `cards/scenes` 中的关键路径也有真实 artifact + substantive/provenance evidence；
- 但仍要避免把它做回 deterministic semantic synthesis。

## Definition of done

本线已达到其文档刷新前提：

1. cards 侧不再只是 scaffold shell / 单一 world-card 的弱证据；
2. 更强的 substantive closeout evidence 已进入 workflow/tests 的正向 green 路径；
3. 未回退 Route A1 / Route A2；
4. `test/cards/proposals.test.ts`、`npm run typecheck`、`npm test -- test/workflow/index.test.ts`、相关 prettier 已通过；
5. G-01 当前剩余 blocker 应改写为 PASS acceptance/archive closeout evidence 与 acceptance report refresh，而不是继续把 cards substantive evidence 列为主要 blocker。

## 这之后值得做的事

- 刷新 acceptance report
- 保持 G-01 为 `PARTIAL`
- 评估是否具备走向 `PASS` / archive closeout 的真实证据
