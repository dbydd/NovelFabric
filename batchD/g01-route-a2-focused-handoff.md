# G-01 Route A2 focused handoff (completed this round)

## 当前基线（2026-06-16 最新）

以下事实已经由最新验证链确认：

- `npx vitest run test/cards/proposals.test.ts`：PASS（9/9）
- `npm run typecheck`：PASS
- `npm test -- test/workflow/index.test.ts`：PASS（16/16）
- `npx prettier --check src/cards/proposals.ts test/cards/proposals.test.ts test/workflow/index.test.ts`：PASS
- `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts src/memory/service.ts`：PASS

## 已完成状态，不要重复做

### 1. 不要再继续修红测 / flaky / timeout

当前代码侧 focused gates 已经回绿。

### 2. 不要再沿用旧 Route A blocker

以下表述已过时：

- `writing.apply` deterministic 生成 `memory/*` / `timeline/branches/*`
- 正向 closeout test 仍手工补 `cards/*` / patch manifest

### 3. Route A1 已完成本轮收口

- `cards.propose` 已从 deterministic semantic closeout 产物降格为 scaffold / proposal shell；
- 它不再是“当前最主要 blocker”；
- 后续 cards 侧如要继续推进，应是“如何证明超出 scaffold shell 的 substantive closeout evidence”，而不是重复 A1。

## 本轮已完成收口与当前剩余 blocker

> **Route A2 已补上 `memory/*` / `timeline/branches/*` 的 real-path workflow evidence；cards substantive evidence 也已推进到新的 partial real-path completeness，当前剩余 blocker 已收窄为 PASS 级 acceptance/archive closeout。**

也就是说：

- 当前 green workflow 路径已不再只是诚实声明“这些 roots 可以为空”；
- `memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches` 现在都有 workflow closeout artifact evidence；
- 但这仍不能直接推出“canonical resource filling 已完成”或“G-01 可 close”。

## Route A2 结果

本轮已完成的事情：

> **在不回退当前 green workflow 主路径的前提下，为 `memory/*` / `timeline/branches/*` 增加了最小可验证的 real-path filling evidence。**

## 允许修改范围（建议）

优先只在以下范围内工作：

- `src/workflow/index.ts`
- `test/workflow/index.test.ts`
- 如 absolutely necessary，最多扩到 1 个与 memory/timeline closeout 直接相关的现有服务文件

## 禁止事项

- 不修改 `docs/**`
- 不修改 `test/acceptance/**`
- 不修改 `test/e2e/**`
- 不回退 Route A1 已建立的 scaffold/proposal shell 语义
- 不做 browser / external-swarm / report 新功能
- 不把任务扩成完整 story systems 大改

## 本轮交付结果

本轮已满足 Route A2 的最小真实收口目标：

- workflow 主路径现在为以下 roots 提供真实 closeout artifact evidence：
  - `memory/global/*`
  - `memory/chapters/*`
  - `memory/agents/*`
  - `timeline/branches/*`
- closeout coverage 对这些 roots 不再只是 `artifactPath: null` / allowed-empty；
- 当前后续工作重点不再是“让 memory/timeline roots 出证据”，也不再是“继续把 cards 当成主要缺口”；而是“把 G-01 的剩余 blocker 收窄并补齐 PASS 级 acceptance/archive evidence”。

## 当前不要追求的东西

- 不要求一步到位把 G-01 关账；
- 不要求 browser evidence；
- 不要求完整 cards semantic filling 重做；
- 不要求 StoryGraph / StorySwarm / ReportAgent 扩张。

## 验证要求

至少跑：

```bash
npm run typecheck
npm test -- test/workflow/index.test.ts
npx prettier --check src/workflow/index.ts test/workflow/index.test.ts
```

若新增最小 memory/timeline 服务测试，再补对应 focused test。

## Definition of done

Route A2 本轮已达到完成条件：

1. 未回退当前 green workflow 主路径；
2. `memory/*` / `timeline/branches/*` 已不再只是 allowed-empty；
3. `test/workflow/index.test.ts` 的最新已验证链证明这些 roots 已出现最小真实 evidence；
4. typecheck / workflow focused test / prettier 已通过；
5. G-01 的剩余 blocker 已收窄到 PASS 级 acceptance/archive evidence；cards 侧已从 earlier scaffold/world-only 弱证据推进到更强的 partial real-path completeness。

## 后续组织说明

Route A2 本轮已完成；后续应转入：

- G-01 继续保持 `PARTIAL` 状态下的 acceptance evidence 刷新；
- PASS 级 real-path acceptance report / archive closeout 归档。
