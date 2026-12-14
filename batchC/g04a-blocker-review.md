## Review
- Correct: `buildSimulationContextPack` 已新增 actor↔agent 绑定校验；调用先做 `requireAnyCapability(..., [SIMULATION_CONTEXT_PACK_CAPABILITY])`，随后调用 `requireActorAgentContextPackAuthorization(...)`，只有 `actor === agent` 或显式具备 `simulation.context_pack_as_agent.<agent>` 时才允许继续。证据：`src/simulation/index.ts:243-256`, `src/simulation/index.ts:463-476`。
- Correct: 新 capability 例外是按显式 capability 名精确放开的，不是通配放开。实现拼接的 capability 名为 `simulation.context_pack_as_agent.<agent>`，且当前代码库里只在 `src/simulation/index.ts` 定义/检查该前缀。证据：`src/simulation/index.ts:20`, `src/simulation/index.ts:469-471`；代码搜索 `context_pack_as_agent` 仅命中 `src/simulation/index.ts` 与测试文件。
- Correct: G-04a 最小第一刀原有字段接线仍在，payload 继续包含 `currentTimeline`、`recentSessionEvidence`、`knowledgeEvidence`、`authorizedMemoryEvidence`、`relevantEntities`、`latestTurns`。证据：`src/simulation/index.ts:259-281`；字段断言见 `test/simulation/index.test.ts:210-274`。
- Correct: 授权内存读取范围仍限定为 `memory/global/**` 与 `memory/agents/<agent>/**`，没有回退成按 actor 任意扫私有 memory。证据：`src/simulation/index.ts:359-379`。测试同时验证了 `memory/agents/characters/private-note.md` 不会混入 `agent=kp` 的 pack。证据：`test/simulation/index.test.ts:254-274`。
- Correct: 针对 blocker fix 的三条关键路径都有测试覆盖：自取 own-agent pack、未授权 cross-agent denial、显式 capability override 成功。证据：`test/simulation/index.test.ts:333-454`。
- Correct: 当前实现面仍收敛在 simulation context-pack 本身，没有扩展到 swarm / workflow / report / G-01。实际 diff 仅落在 `src/simulation/index.ts` 与 `test/simulation/index.test.ts`；`src/workflow/index.ts` 只是沿用 `buildSimulationContextPack` 现有入口，没有新增 G-04a 范围外能力。证据：`batchC/g04a-blocker-fix-result.md:3-16`；`git diff --stat -- src/simulation/index.ts test/simulation/index.test.ts src/swarm src/workflow src/report src/commands/simulation.ts` 仅显示前两文件有改动；`src/workflow/index.ts:517-529` 中的 `simulation.context-pack` 调用形态未见本次改动。
- Note: CLI 仍保留 `--actor` 与 `--agent` 两个分离参数，但由于授权逻辑已下沉到 `buildSimulationContextPack` 服务层，这个分离参数本身不再构成越权缺口。证据：`src/commands/simulation.ts:70-89` 对应服务层强校验见 `src/simulation/index.ts:243-256`。
- Note: `workflow` 路径会以 `actor: request.actor`、`agent: roleAgent` 调 `buildSimulationContextPack`（`src/workflow/index.ts:517-529`）。因此若 workflow 未来要为角色 agent 生成 pack，仍需 capability manifest 中显式授予对应 `simulation.context_pack_as_agent.<role>`；当前 fix 在此边界上是安全但较严格的。
- Note: 依据 `docs/architecture/story-swarm-runtime.md:8-20`，完整每轮上下文未来仍应补齐 `soul.md`、任务说明、角色/规则/世界卡等；本次 fix 只验证 blocker 范围内的 memory 授权与最小字段接线，不覆盖该更大范围缺口。
- Note: 按任务说明应读取 `plan.md` 与 `progress.md`，但仓库内不存在 `plan.md`；本次实际依据 `progress.md`、`batchC/g04a-review.md`、`batchC/g04a-blocker-fix-result.md` 与当前代码/测试完成复核。
- Note: 实测验证通过：`npm run typecheck` 通过；`npm test -- test/simulation/index.test.ts` 通过，7/7 tests passed。

### overall verdict
通过。当前工作树上的 G-04a blocker fix 已修复先前的 actor 借 `--agent` 读取他人私有 memory 的缺口；显式例外 capability 仅在精确授权时放开；最小第一刀字段接线仍完整保留；实现范围未外溢到 swarm/workflow/report/G-01 的新增改动面。

### blockers
1. 本次复核范围内未发现 blocker。

### non-blockers
1. `workflow` 继续复用同一服务层授权逻辑，安全性依赖 capability manifest 配置完整性；若后续要让 orchestrator 代角色批量出 pack，需要显式补授对应 `simulation.context_pack_as_agent.<role>`，否则会按设计拒绝。
2. 测试覆盖的是服务层与 fixture 级行为；尚未见单独的 CLI/integration case 专门断言 `simulation context-pack --actor role_agent --agent kp` 被拒绝，但服务层测试已覆盖同一授权路径。

### residual risks
1. `simulation.context_pack_as_agent.<agent>` 目前是 capability-name-based 例外，仅在 `buildSimulationContextPack` 边界执行；未来若新增别的“按 agent 物化私有上下文”的入口而未复用这段授权逻辑，仍可能重新引入类似漏洞。`batchC/g04a-blocker-fix-result.md` 也已注明这一点。
2. `authorizedMemoryEvidence` 依然是目录级最小 deterministic 规则（`memory/global/**` + `memory/agents/<agent>/**`），还未支持更细粒度的显式授权元数据或 cross-profile redaction 语义；若后续设计引入共享/委托读取模型，需要同步扩展这里的判定。
3. 这一刀只验证 G-04a blocker 与字段保留；按 `docs/architecture/story-swarm-runtime.md`，完整 simulation 上下文仍缺 `soul.md`、任务说明、角色/规则/世界卡等证据面，属于后续 G-04 范围风险而非本 fix 回归问题。
