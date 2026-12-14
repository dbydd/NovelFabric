# Blocker: knowledge compile failure

## Scope

- 仅处理 knowledge blocker 范围：`src/knowledge/index.ts` 的重复声明/编译问题，以及 targeted tests 中由该问题暴露出的断言偏差。
- 未处理 docs/verify 分层问题。

## Changed files

1. `src/knowledge/index.ts`
   - 将 capability manifest 变量重命名为 `capabilityManifest`，避免与 knowledge index manifest 的 `indexManifest` 重复声明。
   - 使用 `indexManifest` 写入 `knowledge/indexes/manifest.json`。
   - 保持 rebuild/build 写操作的 capability 授权参数。

2. `test/cli/project-workspace.test.ts`
   - 将 materialize 测试从要求 `created` 包含预置 fixture 中已有的 `imports/normalized` 和 `simulation/active-session.txt`，改为验证这些路径仍存在于 materialized workspace 中。
   - 保留对 `reports` 新创建项的断言。

## Validation

### `npm run typecheck`

- 首次运行：失败，`src/knowledge/index.ts` 中 `manifest` 重复声明。
- 修复后运行：通过。
- 输出摘要：`tsc -p tsconfig.json --noEmit` 成功退出。

### Targeted tests

Command:

```bash
npm test -- test/knowledge/index.test.ts test/cli/knowledge-recall-context-pack.test.ts test/cli/project-workspace.test.ts
```

- 修复编译问题后首次运行：`project-workspace.test.ts` 失败，断言要求 `created` 包含 fixture 中已存在的 `imports/normalized`。
- 校正测试后运行：通过。
- 输出摘要：3 个 test files 全部通过，14 个 tests 全部通过。

## Residual risks

- 仓库当前存在既有未提交改动；本任务只修改了上述 knowledge blocker 相关文件与输出/进度文件。
- 未运行全量测试或 lint/build；用户只要求 typecheck 和指定 targeted tests。
