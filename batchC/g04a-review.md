## Review
- Correct: `buildSimulationContextPack` 现在明确把 `currentTimeline`、`recentSessionEvidence`、`knowledgeEvidence`、`authorizedMemoryEvidence`、`relevantEntities`、`latestTurns` 写入 payload，满足本次 G-04a 结果文档声称的最小 context integration 字段集。证据见 `src/simulation/index.ts:259-279`；对应断言见 `test/simulation/index.test.ts:190-253`。
- Correct: `recentSessionEvidence` 的内容不是空壳，包含 `sessionManifest.path/hash/turnCount/status` 和最近 turn 列表；`knowledgeEvidence` 会优先读取 `knowledge/`，为空时回退 `project.md`；`authorizedMemoryEvidence` 只按 `memory/global/**` 与 `memory/agents/<agent>/**` 两个根收集。证据见 `src/simulation/index.ts:324-379`。
- Correct: 从本次实现面看，G-04a 代码改动集中在 `src/simulation/index.ts` 与 `test/simulation/index.test.ts`；没有把 context-pack 逻辑扩展进 `src/swarm/**`、ReportAgent 或 G-01 收口面。辅助证据：`batchC/g04a-min-result.md:3-16` 与本次 `git diff --name-only -- src/swarm src/report src/agent-runtime/tasks.ts src/workflow/index.ts src/commands/simulation.ts test/simulation/index.test.ts src/simulation/index.ts` 仅出现 `src/simulation/index.ts`、`test/simulation/index.test.ts`，另有一个无关的 `src/agent-runtime/tasks.ts` 文案改动（`src/agent-runtime/tasks.ts:928-931`）。
- Blocker: 目前“未授权 memory 不泄漏”只在“为 `kp` 生成 `kp` pack”这个路径上成立，但实现没有把 `actor` 与 `agent` 绑定，导致具备 `simulation.append_turn` 的任意 actor 都可以请求别的 agent 的私有记忆。`buildSimulationContextPack` 仅校验 `request.actor` 是否有 `simulation.append_turn`（`src/simulation/index.ts:245-247`），随后直接信任 `request.agent` 并读取 `memory/agents/<agent>`（`src/simulation/index.ts:250-257`, `src/simulation/index.ts:359-379`）。CLI 还显式把 `--actor` 与 `--agent` 分开暴露（`src/commands/simulation.ts:73-87`）。而 fixture 中 `role_agent` 确实拥有 `simulation.append_turn`（`fixtures/workspaces/valid-basic/.novelfabric/capabilities.toml:4-6`）。因此 `role_agent` 可以构造 `--agent kp --actor role_agent`，拿到 `memory/agents/kp/**`，这与本次审查重点 2 相冲突。
- Note: 当前测试只验证“当 `agent=kp` 时，不会把 `memory/agents/characters/**` 混进来”（`test/simulation/index.test.ts:234-253`），没有覆盖“低权限 actor 伪装成别的 agent 请求 context-pack”的越权场景，因此未能拦住上面的泄漏问题。
- Note: 依据 `docs/architecture/story-swarm-runtime.md:65-73`，每轮最少上下文还应包含 `soul.md`、当前任务说明、角色/规则/世界卡等；这次最小第一刀只补上了 timeline / recent session / knowledge / authorized memory 这一层，尚未达到文档定义的完整输入面，但这更像后续 G-04 延续项，不是“是否超范围实现”的问题。
- Note: 本次我实际复验了 `npm run typecheck` 与 `npm test -- test/simulation/index.test.ts`，两者均通过；与 `batchC/g04a-min-result.md:18-40` 的声明一致。
- Note: 按任务说明应读取 `plan.md` 与 `progress.md`，但仓库内未找到 `plan.md`；本次审查实际基于 `progress.md`、`batchC/g04a-min-result.md`、`docs/architecture/story-swarm-runtime.md` 与当前 diff 进行。

### overall verdict
存在 blocker，不建议把当前版本视为“unauthorized memory 不泄漏”已达标的 G-04a 完成态。字段接线和最小范围控制基本正确，但权限边界仍可被 `actor/agent` 脱钩绕过。

### blockers
1. `buildSimulationContextPack` 存在跨 agent 私有记忆泄漏风险：拥有 `simulation.append_turn` 的 actor 可以为任意 `agent` 生成 context-pack，并读到 `memory/agents/<agent>/**`。证据：`src/simulation/index.ts:245-257`, `src/simulation/index.ts:359-379`; `src/commands/simulation.ts:73-87`; `fixtures/workspaces/valid-basic/.novelfabric/capabilities.toml:4-6`。

### non-blockers
1. 本次改动确实把要求中的 6 个字段显式纳入 context-pack，并有测试覆盖。证据：`src/simulation/index.ts:259-279`; `test/simulation/index.test.ts:190-253`。
2. 本次切口总体保持在 G-04a 最小第一刀，没有扩到 swarm task/ReportAgent/G-01；`src/agent-runtime/tasks.ts:928-931` 只是无关的 runtime 提示文案调整。
3. 定向验证通过：`npm run typecheck`、`npm test -- test/simulation/index.test.ts`。

### residual risks
1. `authorizedMemoryEvidence` 当前仍是基于固定目录规则的最小 deterministic 过滤，没有读取未来可能出现的显式授权元数据；后续若要支持 cross-profile grant，这一实现还不够。
2. `knowledgeEvidence` 只是目录枚举 + excerpt，不是按 query/agent/timeline 做相关性排序；它满足“接上 evidence”的第一刀目标，但还不是完整的 StoryRAG 注入。
3. 依 `docs/architecture/story-swarm-runtime.md:65-73`，完整 simulation 上下文还缺 `soul.md`、任务说明、角色/规则/世界卡等显式证据面，后续继续做 G-04 时仍需补齐。
4. 当前工作树整体较脏，虽不影响我对 G-04a 最小切片的定位，但后续收口时需要继续区分本任务变更与其他并行改动。