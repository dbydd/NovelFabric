# G-04 next handoff — post-baseline refresh

## 当前状态（已完成项）

### G-04a 已修复

- `G-04a` 的 actor→agent 越权读取 blocker 已完成修复：`buildSimulationContextPack()` 现在先校验 `simulation.append_turn`，再校验 actor 是否等于 agent，或是否显式拥有 `simulation.context_pack_as_agent.<agent>`。证据见 `batchC/g04a-blocker-review.md`。

### G-04b 已完成

- `G-04b` StorySwarm context completeness baseline 已完成：`simulation context-pack` 现已稳定落入 `agentSoulEvidence`、`cardEvidence`、`timelineEvidence`，同时保留 `knowledgeEvidence`、`authorizedMemoryEvidence`、`latestTurns` 等既有字段；service / CLI 两层测试均已覆盖。证据见：
  - `batchD/g04-post-baseline-audit.md`
  - `batchD/g04-post-baseline-facts.md`

## 当前 truthful scope

### G-04 仍是主开放项，但范围已进一步收窄

- G-04 **不应**继续写成“broader StorySwarm context completeness / ReportAgent evidence gap”这种过宽表述；
- G-04a auth blocker 已完成；
- G-04b context completeness baseline 已完成；
- 因此当前主后续项应明确为：
  1. **`G-04c: structured agent round outputs (M4)`** —— 当前主实现项 / P1
  2. **`ReportAgent evidence gap`** —— 次级后续项 / 更接近 P2

### 当前不再应视为主 blocker 的内容

以下内容不应再被复述成当前主阻塞叙事：

- `G-04a auth bug`
- “context-pack 只是空壳”
- “G-04 还是 broader StorySwarm context completeness”
- 把 `ReportAgent` 大包与 `StorySwarm` baseline 混成一个同级 blocker

## 下一刀

### 下一刀目标名

**G-04c：structured agent round outputs (M4)**

### 执行 handoff

- 下一位执行者请直接使用：`batchD/g04c-structured-round-outputs-handoff.md`
- 本文件只负责在 G-04b 完成后刷新 truthful state，不再作为“去做 G-04b”的执行说明。

## 交付后的状态要求

如果后续继续刷新 G-04 状态，必须保持以下口径：

- 明确写出 `G-04b 已完成`；
- 不再把 `context completeness baseline 缺失` 作为当前主 blocker；
- 将主叙事收窄到 `M4 structured agent round outputs`；
- 将 `ReportAgent evidence gap` 保持为次级后续项，除非未来已有新的专门 closeout 证据。
