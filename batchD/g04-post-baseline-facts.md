# G-04b post-baseline facts

## 前置说明

- 用户点名的 `batchD/g04b-context-baseline-result.md` 与 `batchD/g04b-context-baseline-review.md` 当前仓库中**不存在**；本次事实提取只能基于仍存在的相邻/后继材料：`batchD/g04-next-handoff.md`、`docs/reviews/turn1_gaps.md`，并用 `src/simulation/index.ts`、`test/simulation/index.test.ts`、`test/cli/simulation-swarm.test.ts` 交叉核实。

## 可直接引用的事实（8 条）

1. **G-04 仍是主开放项，但范围已收窄，不该再按泛化 story-systems 大包描述。**
   `docs/reviews/turn1_gaps.md` 明确写明：`G-04` 当前口径已收窄为 **“broader StorySwarm context completeness / ReportAgent evidence gap”**，且 **`G-04a` actor→agent auth blocker 已修复，不应继续混作当前主阻塞叙事**。
   - 证据：`docs/reviews/turn1_gaps.md:69, 191-197`

2. **G-04b 的目标就是补齐 StorySwarm 的 context completeness baseline，而不是扩成 ReportAgent 大包。**
   `batchD/g04-next-handoff.md` 把下一刀明确定义为：**“G-04b：StorySwarm context completeness baseline（只做 M3，不做 M4/M5）”**，并强调 **主 blocker 不是 G-04a，也不是 ReportAgent 大包**。
   - 证据：`batchD/g04-next-handoff.md:18-20, 43`

3. **G-04a 已完成，且其授权边界不应回退。**
   `batchD/g04-next-handoff.md` 说明：`buildSimulationContextPack()` 已先校验 `simulation.append_turn`，再校验 actor 是否等于 agent，或是否显式具备 `simulation.context_pack_as_agent.<agent>`；这就是 G-04a 已完成的修复边界。
   - 证据：`batchD/g04-next-handoff.md:5-6`
   - 代码核实：`src/simulation/index.ts:22, 243-256`

4. **G-04b 完成后，simulation context-pack 已实装 3 个新增证据面：`agentSoulEvidence`、`cardEvidence`、`timelineEvidence`。**
   当前实现中，`buildSimulationContextPack()` 已并行收集并写入这三类字段；这与 handoff 里对 G-04b 的完成定义一致。
   - 证据：`batchD/g04-next-handoff.md:51-67, 107`
   - 代码核实：`src/simulation/index.ts:265-295, 420-446`

5. **`agentSoulEvidence` 已不是口头契约，而是带显式 missing 语义的真实实现。**
   当前服务层会读取 `agents/<agent>/soul.md`；若不存在，则返回 `{ path, missing: true }`，不是静默省略。对应测试也已断言真实 soul 命中与 missing marker 两条路径。
   - 代码核实：`src/simulation/index.ts:420-431`
   - 测试核实：`test/simulation/index.test.ts:340, 439-445`; `test/cli/simulation-swarm.test.ts:284`

6. **`cardEvidence` 与 `timelineEvidence` 已把原先“只有抽象字符串/壳子”的问题收窄。**
   当前实现会收集：
   - `cards/characters/**`
   - `cards/rules/**`
   - `cards/world/**`
   - `timeline/index.json`
   - 当前 branch/timepoint 相关文件
   对应测试明确断言了 `cards/characters/aria.md`、`cards/rules/time-gear.md`、`cards/world/rain-city.md`、`timeline/index.json`、`timeline/branches/main.json`、`timeline/timepoints/main/scene-001.json` 进入 context-pack。
   - 代码核实：`src/simulation/index.ts:433-446`
   - 测试核实：`test/simulation/index.test.ts:343-355`; `test/cli/simulation-swarm.test.ts:288-300`

7. **G-04b 完成并没有破坏原有最小安全面；旧的 context-pack 关键字段仍保留。**
   handoff 明确记录原有 pack 已包含 `currentTimeline`、`sourceExcerpt`、`relevantEntities`、`recentSessionEvidence`、`knowledgeEvidence`、`authorizedMemoryEvidence`、`latestTurns`、`instructions`；同时 `authorizedMemoryEvidence` 仍只限 `memory/global/**` + `memory/agents/<agent>/**`。当前实现与测试也保持这一边界，且测试确认未把“未经授权的角色私有记忆”混入结果。
   - 证据：`batchD/g04-next-handoff.md:13-14, 107-108`
   - 代码核实：`src/simulation/index.ts:257-295`
   - 测试核实：`test/simulation/index.test.ts:357`

8. **因此，哪些 blocker 已不再是当前主问题，仓库口径已经很清楚：**
   - **不再是当前主问题的 1：`G-04a auth bug`**，因为它已修复；
   - **不再是当前主问题的 2：`context-pack 只是空壳`**，因为 G-04b baseline 已把 soul/cards/timeline 三块显式证据接进来；
   - **不再是当前主问题的 3：把 ReportAgent 大包与 StorySwarm baseline 混成同一级 blocker**，因为 review 已明确 ReportAgent 子项更接近 P2。
   handoff 甚至直接写明：如果这刀完成，**“不应再把‘G-04a auth bug’或‘context-pack 只是空壳’作为同一级 blocker 重复描述。”**
   - 证据：`batchD/g04-next-handoff.md:143-148`
   - 佐证：`docs/reviews/turn1_gaps.md:194, 197`

## 最小结论

基于现存材料，**G-04b 已完成的核心内容**可以准确概括为：

- 在不扩到 ReportAgent / workflow 大包的前提下，给 `simulation context-pack` 补上了 `agentSoulEvidence`、`cardEvidence`、`timelineEvidence` 三类**显式、稳定、可测**的 StorySwarm baseline 证据；
- 同时保住了 G-04a 的授权边界和既有 `knowledgeEvidence` / `authorizedMemoryEvidence` / `latestTurns` 行为。

因此，**当前主问题**应继续表述为：

- `G-04` 剩余的是更广义的 **StorySwarm context completeness 后续项 / ReportAgent evidence gap**；
- **而不是**再回头把 `G-04a auth bug`、`context-pack 空壳`、或 `ReportAgent 大包` 混成同一个当前 blocker。
