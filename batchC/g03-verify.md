# G-03 最小安全修复验证报告

日期：2026-06-15  
工作目录：`/Users/dbydd/vibe-agent-working-dir/git-projects/NovelFabric`

## 验证范围
按要求只读验证当前工作树上的 G-03 最小安全修复，执行并记录：

1. `npm run typecheck`
2. `npm test -- test/memory/service.test.ts`
3. `npx prettier --check src/memory/service.ts src/commands/memory.ts test/memory/service.test.ts`

补充检查：查看了相关 diff 与工作树状态，以确认本次验证对应的改动面。

## 当前工作树状态（相关证据）
执行：

```bash
git status --short
git diff -- src/memory/service.ts src/commands/memory.ts test/memory/service.test.ts
```

观察：
- 工作树整体是脏的，存在大量未提交修改；本次 G-03 相关文件主要是：
  - `src/memory/service.ts`
  - `test/memory/service.test.ts`
- `src/commands/memory.ts` 在 prettier 检查范围内，但 diff 中未见本次 G-03 相关逻辑修改。

## 命令执行结果

### 1) Typecheck
执行：

```bash
npm run typecheck
```

结果：通过。

原始输出：

```text
> novelfabric@0.1.0 typecheck
> tsc -p tsconfig.json --noEmit
```

## 2) 定向测试
执行：

```bash
npm test -- test/memory/service.test.ts
```

结果：通过，`1` 个测试文件通过，`5` 个测试通过。

原始输出：

```text
> novelfabric@0.1.0 test
> vitest run --passWithNoTests test/memory/service.test.ts


 RUN  v4.1.8 /Users/dbydd/vibe-agent-working-dir/git-projects/NovelFabric


 Test Files  1 passed (1)
      Tests  5 passed (5)
   Start at  18:23:02
   Duration  373ms (transform 48ms, setup 0ms, import 77ms, tests 208ms, environment 0ms)
```

## 3) Prettier 格式检查
执行：

```bash
npx prettier --check src/memory/service.ts src/commands/memory.ts test/memory/service.test.ts
```

结果：通过。

原始输出：

```text
Checking formatting...
All matched files use Prettier code style!
```

## 改动意图与验证结论
从相关 diff 可见，G-03 当前最小包的核心行为是：

- `recallMemory()` 不再无条件读取目标 `profile` 的 agent memory。
- 只有以下情况才允许读取 `memory/agents/<profile>`：
  - `actor === profile`
  - `actor` 显式拥有 `memory.read_profile:<profile>` capability
- 若无权限，则仍可读取全局记忆，但会：
  - 不返回目标 profile 私有记忆结果
  - 在返回体中暴露 `deniedCount` / `redactedCount`
- 新增测试覆盖：
  - 默认仅能回忆 own + shared memory
  - 无显式 capability 时会过滤 cross-profile memory 且返回过滤计数
  - 有显式 `memory.read_profile:other` capability 时允许跨 profile 回忆

## 是否可接受
结论：**可接受（作为 G-03 当前“最小安全修复”）**。

依据：

1. **安全目标命中**：已阻止无显式授权的 cross-profile memory recall，这是最关键的最小修复点。
2. **类型/测试/格式三项验证全绿**：
   - `npm run typecheck` 通过
   - 定向测试 `test/memory/service.test.ts` 通过
   - prettier 检查通过
3. **测试覆盖与修复逻辑一致**：新增测试直接验证了权限收敛与显式授权放行两条主路径。
4. **改动面较小**：主要集中在 `src/memory/service.ts` 与对应测试，符合“最小包”特征。

## 仍存边界 / 风险
以下不是本次最小包拒收理由，但应知悉：

1. **只做了定向测试，不代表全量回归已完成**。本次按任务要求未跑全套 `npm test` / lint / build。
2. **工作树整体是脏的**，仓库中还有许多其他未提交修改；本报告仅能说明当前工作树上这组 G-03 相关改动在指定验证项下通过。
3. `deniedCount` / `redactedCount` 当前是聚合计数，若后续 CLI/API 合约对 redaction 语义有更严格要求，可能还需要补充契约级验证。

## 最终判断
**G-03 当前最小包：接受。**

在“只读验证 + 指定三项命令”这个范围内，没有发现阻塞问题。