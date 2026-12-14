# G-01 Route A refreshed handoff

## 为什么需要刷新 Route A

旧 Route A 的两条核心 blocker 叙事已经被最新语义审计否定或收窄：

1. **已过时：** `writing.apply` 不再 deterministic 生成 `memory/*` / `timeline/branches/*`
   - 当前 `src/workflow/index.ts` 中 `writing.apply` 只产出 `writing/chapters/<jobId>.md`
2. **已过时：** focused workflow 正向 closeout 主路径不再手工补 `cards/*` / patch artifacts manifest
   - 当前正向主路径已经改成真实 workflow 链；手工造景只存在于负向 fixture 场景

因此，后续不能再按旧 Route A 继续组织。

## 当前真正剩余的代码侧 / closeout-side blocker

基于 `batchD/g01-closeout-semantics-audit.md` 与 `batchD/g01-closeout-semantics-facts.md`，并结合 Route A1 已落地后的最新状态：

### Blocker 1：`cards.propose` 已降格为 scaffold/proposal shell，但仍未形成 full closeout

- Route A1 已把旧的 deterministic semantic closeout 叙事收紧为 proposal shell/scaffold。
- 这意味着旧文案中“`cards.propose` 仍 performs deterministic core synthesis”已经不是最新真相。
- 但当前 green 主路径依然**没有**给出 canonical cards 已完成 substantive model/proposal-backed semantic filling 的 closeout 证据；也就是说，这里从“错误 closeout claim”收缩成了“仍缺 full closeout evidence”。

### Blocker 2：`memory/*` / `timeline/branches/*` 目前只是 allowed-empty

- 当前 green 主路径中，这些 roots 在 `verifyWorkflow()` / 正向 writing closeout 测试里被明确允许为空。
- 这不再是 deterministic ownership 违规点，但也**不是** closeout 级 filling evidence。
- 也就是说：
  - 当前仓库已经诚实记录“它们为空且 gap 未关闭”
  - 但后续若要真正 closeout，仍需要 real-path model/proposal-backed filling evidence

## 本 handoff 的后续可执行方向

### Route A1：cards.propose ownership-boundary fix（已完成本轮收口）

已完成结果：

- `cards.propose` 不再应被描述成 deterministic semantic closeout 产物；
- 当前更准确的状态是 scaffold/proposal shell。

剩余意义：

- 后续若还要继续推进 cards 侧 closeout，应补 canonical cards 的 substantive semantic filling evidence，而不是重复 Route A1 本身。

### Route A2：memory/timeline filling evidence path

只针对：

- `src/workflow/index.ts`
- `test/workflow/index.test.ts`
- 必要时一个最小现有服务文件

目标：

- 在不回退当前 green workflow 主路径的前提下，补一条真实的 `memory/*` / `timeline/branches/*` filling evidence 路径；
- 让这些 roots 不再只是 `allowed-empty`，而能产出最小的 model/proposal-backed closeout 证据。

## 哪个更优先

若目标是尽快推进 G-01 closeout，建议现在优先：

1. **Route A2（memory/timeline filling evidence）**
   - 因为 QA / gap / acceptance report 当前仍显式把这一面写成“缺证据”
   - 这是最新最主要的剩余 blocker
   - 更容易形成新的 real-path evidence
2. **cards 侧 closeout evidence follow-up（不是重复 Route A1）**
   - Route A1 已经完成对 deterministic semantic closeout claim 的降格/收口
   - 后续若继续处理 cards，应聚焦“如何证明超出 scaffold shell 的 substantive closeout”，而不是再把旧 blocker 当现状

## 当前不应再做的事

- 不要再继续修 timeout / flaky / retry
- 不要再沿用“`writing.apply` deterministic 生成 memory/timeline”这条过时 blocker
- 不要再沿用“正向 closeout test 仍手工补 cards/manifest”这条过时 blocker

## 当前组织结论

- 本轮“修红测/修门禁 + Route B 文档收口 + Route A1 blocker 文案校正”阶段已经完成
- 后续若继续 toward goal，应新开一个**精确的 Route A2 / cards-closeout-evidence follow-up**，并从上面两个方向中选一个切入，而不是重复旧叙事
