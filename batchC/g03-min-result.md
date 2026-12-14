# G-03 最小安全修复结果

## Changed files
- `src/memory/service.ts`
- `test/memory/service.test.ts`

## Diff summary
- `recallMemory` 现在默认只检索 `memory/global/**` 与当前 profile 的 own memory；不再默认扫 `memory/branches` / `memory/chapters` / 其他 profile 的 agent memory。
- 新增跨 profile 读取门槛：仅当 `actor === profile` 或 capability manifest 显式授予 `memory.read_profile:<profile>` 时，才会把目标 profile 的 `memory/agents/<profile>.md` 纳入 recall。
- `MemoryRecallResult` 新增稳定可测试过滤统计字段：`deniedCount`、`redactedCount`。
- 保持 append / propose shared / apply shared 既有行为不变，并通过原有测试继续覆盖。
- 新增最小测试覆盖：
  - `main_agent` 默认可读 own + shared
  - `main_agent` / `role_agent` 无 `memory.read_profile:other` 时跨 profile 被过滤且统计可见
  - 显式授权 `memory.read_profile:other` 后可读目标 profile

## Commands
1. `npm run typecheck`
   - 结果：通过
2. `npm test -- test/memory/service.test.ts`
   - 结果：通过（5 tests passed）
3. `npx prettier --check src/memory/service.ts src/commands/memory.ts test/memory/service.test.ts`
   - 结果：通过
4. 调试期间曾运行：
   - `npm test -- test/memory/service.test.ts`（初次通过，修改后再次回归）
   - `git diff -- src/memory/service.ts src/commands/memory.ts test/memory/service.test.ts`
   - 若干只读 `node --input-type=module` 探针，用于确认 capability manifest 语法与 recall 当前行为

## Validation output
- `npm run typecheck`
  - `tsc -p tsconfig.json --noEmit` 完成，无报错。
- `npm test -- test/memory/service.test.ts`
  - `Test Files  1 passed (1)`
  - `Tests  5 passed (5)`
- `npx prettier --check ...`
  - `All matched files use Prettier code style!`

## Residual risks
- 当前 `deniedCount` / `redactedCount` 以“目标 profile memory 被整体过滤一次”计数，不是按文件数或命中条数细分；满足本次最小安全修复与稳定测试要求，但若后续要扩展到更多 memory 域（如 branch/chapter/profile 子目录），需先统一统计语义。
- 本次未改 `src/commands/memory.ts`，CLI 仅透传 service 返回值；上层若对 recall JSON 做强 schema 断言，需要同步接受新增统计字段。
