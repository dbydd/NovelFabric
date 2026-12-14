# G-01 Route A2 wirepoints

## 只读定位结论

### 1. workflow 当前哪里最适合挂 memory/timeline evidence

`src/workflow/index.ts` 里与 closeout 最相关的后段 stage 是：

- `simulation.context-pack`
- `swarm.task.create`
- `report.task.create`
- `writing.context-pack`
- `writing.draft`
- `writing.apply`
- `writing.review`

当前现状：
- `writing.apply` 只写 `writing/chapters/<jobId>.md`
- `writing.review` 只写 `writing/review-notes/<jobId>.json`
- `verifyWorkflow()` 会检查 `memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches`，但当前这些 root 允许为空，仅记 warning

### 2. memory 侧已有可复用服务

`src/memory/service.ts` 现有能力：

- `appendMemory(...)`
  - 写入 `memory/agents/<profile>.md`
  - capability: `memory.write_own`
- `proposeSharedMemory(...)`
  - 生成 shared memory proposal
  - capability: `memory.propose_shared`
- `applySharedMemoryProposal(...)`
  - 默认写入 `memory/global/shared.md`
  - capability: `memory.apply_shared`

这说明：
- **memory/global** 与 **memory/agents** 已有现成 proposal/apply 或 append 路径；
- Route A2 不需要新发明 memory 服务；
- 更合理的是让 workflow 在后段真实 run path 中调用这些现有服务，产出 closeout evidence。

### 3. timeline 侧没有现成 semantic materialization service

仓内没有 `src/timeline/index.ts` 或类似 timeline 写入服务。

现有关于 timeline 的事实：
- `src/commands/timeline.ts` 明确说：
  - 不暴露 deterministic core timeline materialization command
- workspace/layout 与 web/UI、knowledge 层都承认 `timeline/branches/` 是 canonical surface
- simulation session 自身有 `timeline: "main"`

这说明：
- Route A2 若要让 `timeline/branches/*` 不再只是 allowed-empty，**很可能需要在 workflow 或相邻最小服务里新增一个极小写入路径**；
- 但不能做成新的 deterministic 大系统；
- 最合理的方向是：把 timeline branch artifact 作为 workflow run 后段的派生产物，绑定 provenance/source anchors/evidence。

## 推荐最小接法

### memory
优先复用现有 memory 服务：

1. 在 `writing.review` 之后，基于当前 workflow 已有 artifacts（chapter、review、simulation turn/log、report）整理最小 shared memory content；
2. 用 `proposeSharedMemory(...)` + `applySharedMemoryProposal(...)` 产出：
   - `memory/global/shared.md`
3. 如需角色侧 evidence，可用 `appendMemory(...)` 为当前 profile 追加：
   - `memory/agents/<profile>.md`
4. `memory/chapters/*` 若必须覆盖，可考虑写入与当前 chapter/job 对齐的最小章节记忆文件，但仍应带 provenance/evidence，而不是模板空壳。

### timeline
最小可行方向：

1. 不做通用 timeline materializer；
2. 仅在 workflow closeout path 中，围绕当前 session/job 写一个最小 branch evidence artifact 到：
   - `timeline/branches/<jobId>.json` 或等价命名
3. 内容必须至少包含：
   - session/job identity
   - timeline name（如 `main`）
   - source artifact references / hashes
   - why this branch/timeline artifact exists 的最小说明
4. 它应被视为 workflow closeout evidence，而不是完整 timeline authoring system。

## 最佳挂载 stage 建议

### 首选：`writing.review` 之后的 closeout extension
理由：
- 到这个时点，workflow 已经拿到：
  - simulation artifacts
  - report artifact
  - writing chapter
  - review notes
- 最容易从这些真实 artifacts 提炼 memory/timeline evidence
- 不会污染前面的核心 workflow 语义

### 次选：`writing.apply`
不推荐直接挂很多逻辑在这里，因为此前我们已经花很大力气把它从“可疑 closeout synthesis 点”里抽离出来了。

## Route A2 对执行者的约束建议

只允许优先改：
- `src/workflow/index.ts`
- `test/workflow/index.test.ts`
- 如 absolutely necessary：`src/memory/service.ts`
- 如 timeline 必须抽 helper：新增一个**极小** timeline-closeout helper/service 文件，但只能服务当前 workflow closeout evidence path

不要改：
- `docs/**`
- `test/acceptance/**`
- `test/e2e/**`
- `src/cards/**`
- browser / external-swarm / report 新功能

## 这份 wirepoints 的核心价值

执行者不需要再重新探索：
- memory 有现成 proposal/apply/append 路径，可直接复用；
- timeline 没现成服务，最小新增点应围绕 workflow closeout evidence，而不是另做系统；
- 最合适的挂点是 `writing.review` 之后，而不是把 `writing.apply` 又变回大杂烩。
