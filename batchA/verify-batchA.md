# Batch A 只读验证报告

- verifier: Pi coding agent
- 日期: 2026-06-15
- 工作区: `/Users/dbydd/vibe-agent-working-dir/git-projects/NovelFabric`
- 约束: 未修改项目/source 文件；仅执行只读验证命令并记录真实结果。

## 结论

**当前结果不足以接受 Batch A。**

阻塞原因：

1. `npm run typecheck` 失败。
2. 指定的 targeted tests 失败。
3. `npm run format:check` 失败。
4. 补充执行的 `npm run test:e2e:workflow` 也失败，但它是附加证据，不是首要阻塞项；主阻塞已由前三项成立。

---

## Commands / Exit Codes / 关键信息

### 1) `npm run typecheck`

- command:
  ```bash
  npm run typecheck
  ```
- exit code: `2`
- 关键信息:
  ```text
  > novelfabric@0.1.0 typecheck
  > tsc -p tsconfig.json --noEmit

  src/knowledge/index.ts(336,9): error TS2451: Cannot redeclare block-scoped variable 'manifest'.
  src/knowledge/index.ts(360,9): error TS2451: Cannot redeclare block-scoped variable 'manifest'.
  ```
- 判断:
  - TypeScript 编译门禁未通过。
  - 明确阻塞点在 `src/knowledge/index.ts`，`manifest` 重复声明。

---

### 2) `npm test -- test/workspace/doctor.test.ts test/knowledge/index.test.ts test/cli/knowledge-recall-context-pack.test.ts test/cli/project-workspace.test.ts test/acceptance/v4-full-usability.contract.test.ts`

- command:
  ```bash
  npm test -- test/workspace/doctor.test.ts test/knowledge/index.test.ts test/cli/knowledge-recall-context-pack.test.ts test/cli/project-workspace.test.ts test/acceptance/v4-full-usability.contract.test.ts
  ```
- exit code: `1`
- 关键信息摘要:
  ```text
  Test Files  3 failed | 2 passed (5)
  Tests  2 failed | 21 passed (23)
  ```

#### 失败点 A：`test/knowledge/index.test.ts` 与 `test/cli/knowledge-recall-context-pack.test.ts`

- 直接失败原因为源码解析/transform 失败：
  ```text
  [PARSE_ERROR] Identifier `manifest` has already been declared
  File: /Users/dbydd/vibe-agent-working-dir/git-projects/NovelFabric/src/knowledge/index.ts
  ```
- 这与 `typecheck` 的失败位置一致，说明并非单测本身波动，而是 `src/knowledge/index.ts` 当前已无法正常被编译/转换。

#### 失败点 B：`test/cli/project-workspace.test.ts`

- 2 个失败用例：
  - `materializes and validates a workspace through workspace commands`
  - `initializes a workspace whose main_agent can create protected workflow plans`
- 报错：
  ```text
  SyntaxError: Unexpected end of JSON input
  at parseEnvelope
  ```
- 解释:
  - CLI stdout 未能产出测试期望的完整 JSON envelope，或在异常路径下输出为空/不完整。
  - 该问题可能是上游编译/运行失败连带造成，但就当前验证结果而言，它是**实际存在的测试失败**。

#### 通过情况

- 共有 2 个测试文件通过，23 个测试里 21 个通过。
- 但由于存在 3 个 failed files / 2 个 failed tests，整体命令仍明确失败。

---

### 3) `npm run format:check`

- command:
  ```bash
  npm run format:check
  ```
- exit code: `1`
- 关键信息:
  ```text
  Code style issues found in 22 files. Run Prettier with --write to fix.
  ```
- Prettier 报告的文件包括：
  - `src/import/source.ts`
  - `src/knowledge/index.ts`
  - `src/simulation/index.ts`
  - `src/workflow/index.ts`
  - `test/cards/proposals.test.ts`
  - `test/knowledge/index.test.ts`
  - `test/workflow/index.test.ts`
  - 多个 `docs/**/*.md`
  - `scripts/external-swarm-infer.mjs`
  - `AGENTS.md`
  - `CODEX_INFO.md`
  - `PRODUCT_SPEC_2.md`
  - `PRODUCT_SPEC.md`
  - `PROJECT.md`
- 判断:
  - 格式化门禁未通过。
  - 即使不考虑编译/测试失败，单看 style gate 也不能接受。

---

## 补充验证

### 4) `npm run test:e2e:workflow`

> 该命令按要求作为“必要时补充”。由于前三项已经足以判定不可接受，我仍补跑一次以提供更多证据；允许其失败。

- command:
  ```bash
  npm run test:e2e:workflow
  ```
- exit code: `1`
- 关键信息:
  ```text
  Error: Timed out waiting for web bridge at http://127.0.0.1:50617/: TypeError: fetch failed
  ```
- 失败测试:
  ```text
  test/e2e/source-workflow.spec.ts:25:3 › source workflow › runs a source inbox workflow through the browser controls
  ```
- 附加说明:
  - 这是 Web bridge 启动/连通性层面的失败，不是前面 `manifest` 重复声明问题的直接同一类证据。
  - 但它进一步表明当前 Batch A 也未满足浏览器工作流门禁。

---

## 是否足以接受 Batch A

**结论：不接受。**

理由按优先级排序：

1. **硬阻塞**：`npm run typecheck` 失败。
2. **硬阻塞**：指定 targeted tests 失败。
3. **硬阻塞**：`npm run format:check` 失败。
4. **附加负面证据**：`npm run test:e2e:workflow` 失败，显示 Web workflow 也未处于可验收状态。

在当前证据下，Batch A 不满足仓库文档要求的 V4 TypeScript 门禁，不足以进入接受状态。

---

## 我实际执行的命令

```bash
npm run typecheck
npm test -- test/workspace/doctor.test.ts test/knowledge/index.test.ts test/cli/knowledge-recall-context-pack.test.ts test/cli/project-workspace.test.ts test/acceptance/v4-full-usability.contract.test.ts
npm run format:check
npm run test:e2e:workflow
```

## 产物

- 本报告: `batchA/verify-batchA.md`
