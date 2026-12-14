# G-01 第七刀 F 结果

## Summary
已按已观测真实耗时，仅在 `test/workflow/index.test.ts` 中上调两个 real-LLM 长测 timeout 门限；未改实现文件，未增加新的 helper 或稳定化逻辑。

## Changed files
- `test/workflow/index.test.ts`
- `batchD/g01-seventh-cut-f-result.md`（本结果文件，按输出契约写入）

## Diff summary
- `executes generated report context through a workflow pi-task stage`
  - timeout: `360000` → `420000`
- `executes generated writing context through a workflow pi-task stage`
  - timeout: `720000` → `1020000`

## Timeout 调整依据
### 1) report context
- 已观测整份回归真实耗时：`376172ms`
- 原门限：`360000ms`
- 问题：已被真实观测值击穿，超出 `16172ms`
- 新门限：`420000ms`
- 余量：`420000 - 376172 = 43828ms`
- 余量比例：约 `11.6%`

结论：这是基于已观测 worst-case 的小幅上调，避免继续被正常 LLM 波动打穿，但没有无界放大。

### 2) writing context
- 已观测当前版本真实耗时：`922374ms`
- 原门限：`720000ms`
- 问题：已被真实观测值击穿，超出 `202374ms`
- 新门限：`1020000ms`
- 余量：`1020000 - 922374 = 97626ms`
- 余量比例：约 `10.6%`

结论：按已观测 worst-case 加合理余量修正，覆盖当前 real-LLM 波动区间，同时保持改动仅限 timeout 数值。

## Commands
1. `npm test -- test/workflow/index.test.ts`
   - 结果：通过
2. `npx prettier --check test/workflow/index.test.ts`
   - 结果：通过

## Validation
### workflow test
```text
> novelfabric@0.1.0 test
> vitest run --passWithNoTests test/workflow/index.test.ts

 RUN  v4.1.8 /Users/dbydd/vibe-agent-working-dir/git-projects/NovelFabric

 Test Files  1 passed (1)
      Tests  16 passed (16)
   Start at  02:10:34
   Duration  544.51s (transform 105ms, setup 0ms, import 131ms, tests 544.33s, environment 0ms)
```

### prettier
```text
Checking formatting...
All matched files use Prettier code style!
```

## Residual risks
- real-LLM 测试仍受上游 provider 波动影响；本刀只修正当前已观测 timeout 门限，不处理未来可能出现的更大级别外部波动。
- 工作树中存在大量与本刀无关的既有未提交改动；本次未触碰它们。

## Scope check
- 未修改 `src/workflow/index.ts`
- 未修改 `docs/**`
- 未修改 `test/e2e/**`
- 未修改 `test/acceptance/**`
- 未扩展 helper/stabilization 复杂度
