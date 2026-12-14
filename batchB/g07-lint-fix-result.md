# G-07 lint-only 最小修复结果

## 实施内容
- 仅修复 `test/knowledge/index.test.ts` 中 `CommandFailure` 的类型导入问题。
- 具体变更：
  - `import { CommandFailure } from "../../src/errors.js";`
  - 改为 `import type { CommandFailure } from "../../src/errors.js";`
- 未修改业务逻辑。
- 未修改禁止触碰的文件：`docs/reviews/turn1_gaps.md`、`review_runs/**`、`.pi/plans/**`。

## 变更文件
- `test/knowledge/index.test.ts`

## 执行命令与结果
1. `npm run lint`
   - 结果：通过
   - 摘要：`eslint .` 成功退出，无报错输出。
2. `npm run typecheck`
   - 结果：通过
   - 摘要：`tsc -p tsconfig.json --noEmit` 成功退出，无类型错误。
3. `npm run test:runtime`
   - 结果：通过
   - 摘要：3 个测试文件通过，22 个测试通过。
4. `npm test -- test/acceptance/pi-content-acceptance-config.test.ts test/commands/runtime.test.ts test/runtime/config.test.ts`
   - 结果：通过
   - 摘要：3 个测试文件通过，20 个测试通过。

## 验证输出摘要
- lint：
  - `> novelfabric@0.1.0 lint`
  - `> eslint .`
- typecheck：
  - `> novelfabric@0.1.0 typecheck`
  - `> tsc -p tsconfig.json --noEmit`
- runtime tests：
  - `Test Files  3 passed (3)`
  - `Tests  22 passed (22)`
- acceptance-config/runtime/config tests：
  - `Test Files  3 passed (3)`
  - `Tests  20 passed (20)`

## 差异摘要
- 本轮唯一实际代码编辑是把 `CommandFailure` 改为 `import type`，用于消除该测试文件的 lint blocker。
- 没有扩大到 repo-wide lint cleanup。
- 没有重做 G-07 / G-08 / G-09 的其它内容。

## 残余风险
- 当前工作树本身存在大量既有未提交修改；`git diff` 相对 `HEAD` 会显示 `test/knowledge/index.test.ts` 的既存改动。但本轮通过精确编辑只新增了 1 处导入语句变更。

```acceptance-report
{
  "criteriaSatisfied": [
    {
      "id": "criterion-1",
      "status": "satisfied",
      "evidence": "本轮仅对 test/knowledge/index.test.ts 做 1 处定向编辑：将 CommandFailure 从普通导入改为 import type；未修改业务逻辑，也未触碰禁止文件。"
    },
    {
      "id": "criterion-2",
      "status": "satisfied",
      "evidence": "执行 `npm run lint` 后成功退出，输出为 `eslint .`，无 lint 报错。"
    },
    {
      "id": "criterion-3",
      "status": "satisfied",
      "evidence": "执行 `npm run typecheck`、`npm run test:runtime`、`npm test -- test/acceptance/pi-content-acceptance-config.test.ts test/commands/runtime.test.ts test/runtime/config.test.ts` 均通过；其中 runtime tests 为 22/22 通过，指定 acceptance/runtime/config tests 为 20/20 通过。"
    },
    {
      "id": "criterion-4",
      "status": "satisfied",
      "evidence": "本文件已汇总 changed files、commands、validation output、residual risks 与 diff summary。"
    }
  ],
  "changedFiles": [
    "test/knowledge/index.test.ts",
    "batchB/g07-lint-fix-result.md"
  ],
  "testsAddedOrUpdated": [],
  "commandsRun": [
    {
      "command": "npm run lint",
      "result": "passed",
      "summary": "eslint . 成功退出，无报错。"
    },
    {
      "command": "npm run typecheck",
      "result": "passed",
      "summary": "tsc --noEmit 成功退出，无类型错误。"
    },
    {
      "command": "npm run test:runtime",
      "result": "passed",
      "summary": "3 个测试文件、22 个测试全部通过。"
    },
    {
      "command": "npm test -- test/acceptance/pi-content-acceptance-config.test.ts test/commands/runtime.test.ts test/runtime/config.test.ts",
      "result": "passed",
      "summary": "3 个测试文件、20 个测试全部通过。"
    },
    {
      "command": "git status --short",
      "result": "passed",
      "summary": "确认仓库存在大量既有未提交改动；本轮仅写入目标测试文件与结果报告文件。"
    },
    {
      "command": "git diff -- test/knowledge/index.test.ts",
      "result": "passed",
      "summary": "确认该文件相对 HEAD 的 diff 中包含既有未提交改动；本轮新增的目标修改为 import type。"
    },
    {
      "command": "git diff --cached --name-only",
      "result": "passed",
      "summary": "无已暂存文件。"
    }
  ],
  "validationOutput": [
    "lint 输出：`> novelfabric@0.1.0 lint` / `> eslint .`，命令成功退出。",
    "typecheck 输出：`> novelfabric@0.1.0 typecheck` / `> tsc -p tsconfig.json --noEmit`，命令成功退出。",
    "runtime tests 输出：`Test Files  3 passed (3)`，`Tests  22 passed (22)`。",
    "acceptance-config/runtime/config tests 输出：`Test Files  3 passed (3)`，`Tests  20 passed (20)`。"
  ],
  "residualRisks": [
    "工作树存在大量既有未提交修改，且 test/knowledge/index.test.ts 相对 HEAD 含有本轮之外的既存差异；本轮通过定向 edit 仅新增了 import type 修复。"
  ],
  "noStagedFiles": true,
  "diffSummary": "唯一功能性变更是在 test/knowledge/index.test.ts 中把 CommandFailure 改为 type-only import，以消除 lint blocker；另新增 batchB/g07-lint-fix-result.md 记录本轮证据。",
  "reviewFindings": [
    "lint blocker 已按最小范围修复。",
    "未发现需要扩大范围的额外 lint 修复需求。"
  ],
  "manualNotes": "git status 显示仓库已有较多既存修改；本轮未清理或改动这些内容。",
  "notes": "若父会话后续做最终汇总，请以本报告中的精确 edit 记录为准，不要把同文件既有未提交差异误判为本轮新增逻辑修改。"
}
```