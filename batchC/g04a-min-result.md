# G-04a 最小第一刀结果

## Changed files

- `src/simulation/index.ts`
- `test/simulation/index.test.ts`

## Diff summary

- 在 `buildSimulationContextPack` 中加入显式 context integration 字段：
  - `currentTimeline`
  - `recentSessionEvidence`（session manifest + recent turns）
  - `knowledgeEvidence`（优先读取 `knowledge/` 下确定性事实；若为空则回退 `project.md`）
  - `authorizedMemoryEvidence`（仅包含 `memory/global/**` 与当前 agent 对应 `memory/agents/<agent>/**`）
- 保留并继续输出 `relevantEntities` 与 `latestTurns`。
- 新增测试断言：context-pack 包含 timeline / recent evidence / relevantEntities / knowledge evidence / authorized memory evidence，并验证未授权 profile memory 不泄漏。

## Commands run

1. `npm run typecheck`
   - 第一次失败：测试里 `readonly Array<...>` 类型写法不合法。
   - 修正测试类型后再次通过。
2. `npm test -- test/simulation/index.test.ts`
   - 通过，4 tests passed。
3. `npx prettier --check src/simulation/index.ts test/simulation/index.test.ts`
   - 第一次失败：`src/simulation/index.ts` 需要格式化。
   - 执行 `npx prettier --write src/simulation/index.ts test/simulation/index.test.ts` 后重新检查通过。
4. 最终串行复验：
   - `npm run typecheck && npm test -- test/simulation/index.test.ts && npx prettier --check src/simulation/index.ts test/simulation/index.test.ts`
   - 全部通过。

## Validation output

- `npm run typecheck`
  - `tsc -p tsconfig.json --noEmit` 通过。
- `npm test -- test/simulation/index.test.ts`
  - `Test Files  1 passed (1)`
  - `Tests  4 passed (4)`
- `npx prettier --check src/simulation/index.ts test/simulation/index.test.ts`
  - `All matched files use Prettier code style!`

## Residual risks

- 当前 authorized memory 过滤采用最小 deterministic 路径规则：仅收集 `memory/global/**` 与 `memory/agents/<agent>/**`。如果 G-03 后续授权模型需要支持更细粒度 cross-profile grant，本实现还未读取显式授权元数据。
- knowledge evidence 当前是最小 deterministic recall：优先枚举 `knowledge/` 下文件并截取 excerpt；尚未做更强语义排序或 StoryRAG 查询编排，但已满足本次最小 context integration 目标。
