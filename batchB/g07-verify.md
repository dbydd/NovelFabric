# G-07 验证报告

## 结论
G-07 **可接受**。

## 已执行命令与结果

1. `npm run lint`
   - 结果：通过（`eslint .` 无报错）

2. `npm run typecheck`
   - 结果：通过（`tsc -p tsconfig.json --noEmit` 无报错）

3. `npm run test:runtime`
   - 结果：通过
   - 证据：`Test Files 3 passed (3)`，`Tests 22 passed (22)`

4. `npm test -- test/acceptance/pi-content-acceptance-config.test.ts test/commands/runtime.test.ts test/runtime/config.test.ts`
   - 结果：通过
   - 证据：`Test Files 3 passed (3)`，`Tests 20 passed (20)`

5. `npx prettier --check README.md docs/qa/README.md docs/qa/v4-full-usability-acceptance.md STATE.md src/runtime/config.ts src/commands/runtime.ts test/runtime/config.test.ts test/commands/runtime.test.ts test/acceptance/pi-content-acceptance-config.test.ts`
   - 结果：通过
   - 证据：`All matched files use Prettier code style!`

## 代码/文档核对要点

- `src/runtime/config.ts`
  - `materializeRuntimeConfig()` 会真正写出 runtime envelope 与最小 model-role skeleton。
  - skeleton 采用：workflow=`generic-writer`，acceptance=`flash-vibe`。
  - provider 仍是占位值 `replace-with-provider`。
  - `allowGlobalPiConfig` 仍为 `false`。
  - 仍仅写入 metadata-only extensions，没有放宽权限边界。

- `src/commands/runtime.ts`
  - `runtime materialize` 命令已明确暴露，并描述为写入 workflow/acceptance skeleton、Web-safe policy 与 metadata-only extension records。

- `test/runtime/config.test.ts`
  - 覆盖了 skeleton 落盘、占位 provider、`allowGlobalPiConfig=false`、extension metadata-only、doctor 校验等关键路径。

- `test/commands/runtime.test.ts`
  - 覆盖 CLI 输出的 skeleton 结构与“不会写入真实 credentials / 可执行扩展”的约束。

- `test/acceptance/pi-content-acceptance-config.test.ts`
  - 明确校验 workflow=`generic-writer`、acceptance=`flash-vibe` 的分层。

- 文档一致性
  - `README.md`
  - `docs/qa/v4-full-usability-acceptance.md`
  - `STATE.md`
  这些文件都在说明：`runtime materialize` 只负责 seed skeleton，不负责完成 provider / credentials 初始化。

## 判断

G-07 满足验收阈值：

- role skeleton 已真实落盘
- provider 仍是 placeholder，未包含真实 credentials
- targeted tests 通过
- 文档与实现一致
- 未发现权限边界放宽或误扩展到 G-08 / G-09

## 风险

- 仍需后续流程单独补齐真实 provider/credentials；但这不是 G-07 的目标范围。
