# G-04c closeout — structured agent round outputs (M4)

## 当前状态

### 已完成前置项

- `G-04a` auth blocker 已修复：`buildSimulationContextPack()` 现已阻止 actor 借 `--agent` 越权读取他人私有 memory，除非满足 `actor === agent` 或显式具备 `simulation.context_pack_as_agent.<agent>`。证据见 `batchC/g04a-blocker-review.md`。
- `G-04b` StorySwarm context completeness baseline 已完成：`simulation context-pack` 现已稳定落入 `agentSoulEvidence`、`cardEvidence`、`timelineEvidence`，并通过 service/CLI 两层测试。证据见 `batchD/g04-post-baseline-audit.md`、`batchD/g04-post-baseline-facts.md`。

### G-04c 已完成

- `G-04c` 已将单轮输出升级为 M4 structured round outputs：`SimulationTurnProposal` / `SimulationTurn` 现已具备 `intent`、`reasoningSummary`、`actions[]`、`consistencyChecks`，并保留 legacy `summary` / `action` 兼容字段。
- 结构化字段已在 service / CLI 两层测试和 round artifact 落盘路径中验证。证据见 `batchD/g04c-structured-round-outputs-result.md`。

## 当前 truthful scope

- `G-04` 主实现项现已完成，不再属于当前主开放项。
- 当前与 G-04 相关的剩余事项仅应保留为：**`ReportAgent evidence gap` 次级 follow-up**。
- 不应再把 `G-04c` 文档理解成“待执行 handoff”；本文件现作为 closeout / status refresh 记录供后续接手者引用。

## 已完成内容摘要

### 1. 结构化 proposal / round output schema 已落地

当前单轮 agent round 输出已稳定覆盖：

- `intent`
- `reasoningSummary`
- `actions[]`
- `consistencyChecks`
- `citations`
- `evidence`

并满足：

- 字段命名与现有 TypeScript / zod 风格一致；
- CLI / service 层可序列化、可测试、可审计；
- additive 保留 legacy `summary` / `action`，未粗暴破坏旧消费者。

### 2. simulation / swarm task contract 已同步收口

- `createSwarmTask()` 与对应 task contract 已对齐结构化 M4 round result 输出要求；
- parser / apply 路径与 task contract 已同步，不应再复述“prompt 写了 M4、代码仍只吃旧 schema”的旧漂移叙事。

### 3. round artifact / apply 路径已最小对齐

- structured output 已在 proposal、turn 与相关 round artifact 中真实落盘；
- 本刀未扩大到 consistency report / interview / branch-impact report，范围保持在单轮结构化输出闭环。

## 验证证据

来自 `batchD/g04c-structured-round-outputs-result.md` 的最小验证链：

```bash
npm run typecheck
npm test -- test/simulation/index.test.ts
npm test -- test/cli/simulation-swarm.test.ts
```

结论：上述命令已通过，且结构化字段存在、稳定、可落盘。

## 后续口径要求

后续若再刷新 G-04 相关状态，必须保持以下表述：

- `G-04a` 已完成；
- `G-04b` 已完成；
- `G-04c` 已完成；
- `G-04` 不再是当前主开放项；
- 剩余仅为 `ReportAgent evidence gap` 次级 follow-up；
- 不得再把 `G-04c` 写成待执行 handoff，或把“broader StorySwarm context completeness”复述成当前主 blocker。
