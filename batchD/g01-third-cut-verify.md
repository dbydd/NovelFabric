# G-01 third cut 只读验证报告

## 结论

当前工作树上的 G-01 **还不能 closeout**。

这次只读验证显示：

- `npm run typecheck`：**通过**
- `npm test -- test/workflow/index.test.ts`：**失败（16 个测试里 2 个失败）**
- `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`：**失败（2 个文件都有格式问题）**

因此，当前工作树距离 G-01 closeout 至少还差：

1. 先把 `test/workflow/index.test.ts` 当前红测修到稳定通过；
2. 修掉 `src/workflow/index.ts` 与 `test/workflow/index.test.ts` 的 Prettier 格式问题；
3. 补齐 / 证明真实 closeout 证据链，而不只是代码里增加 `closeoutCoverage` 字段与启发式校验；
4. 把 QA / contract / acceptance report 从“active gap + partial coverage”推进到真正 closeout 状态。

---

## 1. 本次执行的命令与结果

### 1.1 `npm run typecheck`

命令：

```bash
npm run typecheck
```

结果：**通过**

关键输出：

```text
> novelfabric@0.1.0 typecheck
> tsc -p tsconfig.json --noEmit
```

未出现 TypeScript 报错。

---

### 1.2 `npm test -- test/workflow/index.test.ts`

命令：

```bash
npm test -- test/workflow/index.test.ts
```

结果：**失败**

关键摘要：

```text
❯ test/workflow/index.test.ts (16 tests | 2 failed)
  × executes generated writing context through a workflow pi-task stage
  × returns stable closeout issues when closeout artifacts are missing or unreadable
```

关键错误输出：

```text
{
  "severity": "error",
  "code": "workflow_pi_task_evidence_missing",
  "path": "import.semantic",
  "message": "Workflow pi-task stage 'import.semantic' completed without an agent task result evidence artifact."
}
```

以及：

```text
{
  "severity": "error",
  "code": "workflow_domain_artifact_invalid",
  "path": "imports/semantic/workflow-writing-step-23409-mqf6mjpg.json",
  "message": "Workflow domain artifact 'imports/semantic/workflow-writing-step-23409-mqf6mjpg.json' failed validation: Path 'simulation/context-packs/import-workflow-writing-step-23409-mqf6mjpg.json' does not exist.; Semantic import source hash no longer matches workspace content.; Semantic import 'chapters' must not be empty.; Semantic import 'characters' must not be empty.; Semantic import 'events' must not be empty.; Semantic import 'cardSeeds' must not be empty.; Semantic import must cite the source text.; Semantic import must cite the import context pack.; Path '.novelfabric/tasks/workflow-fixture/result.json' does not exist."
}
```

两个失败断言位置：

- `test/workflow/index.test.ts:1131`：`expect(verification.valid).toBe(true)` 实际为 `false`
- `test/workflow/index.test.ts:1317`：预期存在某个 `workflow_closeout_resource_missing` issue，但实际断言未满足

这说明当前 G-01 第三刀至少还没有把 workflow closeout 断言稳定到“测试自洽通过”的状态。

---

### 1.3 `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`

命令：

```bash
npx prettier --check src/workflow/index.ts test/workflow/index.test.ts
```

结果：**失败**

关键输出：

```text
Checking formatting...
[warn] src/workflow/index.ts
[warn] test/workflow/index.test.ts
[warn] Code style issues found in 2 files. Run Prettier with --write to fix.
```

这意味着即使忽略功能问题，G-01 当前工作树也还没达到格式门禁要求。

---

## 2. 当前工作树已经做到的部分

只读检查可确认，当前工作树并不是完全没做 G-01：

1. `src/workflow/index.ts` 已把 `verifyWorkflow()` 扩展为返回 `closeoutCoverage`。
2. `WORKFLOW_CLOSEOUT_RESOURCE_ROOTS` 已显式列出 11 个 canonical resource roots：
   - `cards/characters`
   - `cards/rules`
   - `cards/scenes`
   - `cards/world`
   - `memory/global`
   - `memory/chapters`
   - `memory/agents`
   - `timeline/branches`
   - `simulation/turns`
   - `simulation/logs`
   - `writing/chapters`
3. `writing.apply` 路径当前确实接了 `materializeWorkflowCloseoutArtifacts(...)`，会尝试补：
   - `memory/global/<jobId>.md`
   - `memory/chapters/<jobId>.md`
   - `memory/agents/<jobId>.md`
   - `timeline/branches/<jobId>.json`
4. `test/workflow/index.test.ts` 已新增 closeout 方向断言，目标是要求 workflow verify 对 canonical completeness 给出更严格判断。

也就是说，**方向是朝 closeout 靠近的**，但还没有稳定落地。

---

## 3. 当前离 G-01 closeout 还差什么

### 3.1 第一层 blocker：核心 workflow 定向测试仍然是红的

这是当前最直接的 blocker。

只要 `npm test -- test/workflow/index.test.ts` 仍失败，就不能说 G-01 closeout 已经站稳。当前失败不是边角 case，而是正好打在 closeout 相关用例上：

- `executes generated writing context through a workflow pi-task stage`
- `returns stable closeout issues when closeout artifacts are missing or unreadable`

这说明：

- workflow verify 的 closeout 语义还没稳定；
- 测试 fixture / 证据链 / 断言之间还不一致；
- 当前改动还停留在“第三刀进行中”，不是 closeout 完成态。

### 3.2 第二层 blocker：`import.semantic` 的 pi-task evidence / domain artifact 仍不自洽

失败输出里最关键的两类问题是：

1. `workflow_pi_task_evidence_missing`
2. `workflow_domain_artifact_invalid`

而且 invalid 的原因不是单一字段，而是一串完整证据链问题：

- import context pack 路径不存在；
- source hash 与 workspace 内容不匹配；
- `chapters/characters/events/cardSeeds` 为空；
- 缺 source text citation；
- 缺 import context pack citation；
- `.novelfabric/tasks/workflow-fixture/result.json` 不存在。

这说明当前不是单纯 closeoutCoverage 末端检查没写好，而是 **workflow 上游 `import.semantic` 证据模型和测试造景也没有完全对齐**。

### 3.3 第三层 blocker：格式门禁还没过

`src/workflow/index.ts` 与 `test/workflow/index.test.ts` 目前都没有通过 Prettier 检查。

G-01 closeout 按项目门禁不应在这种状态下宣称完成。

### 3.4 第四层 blocker：QA / contract 仍停留在 active gap / partial coverage 语义

只读核对可见：

- `docs/architecture/v4-canonical-resource-materialization-gap.md` 仍是 **active gap** 文档；
- `docs/qa/v4-full-usability-acceptance.md` 仍明确写着 **Fresh Active Gap: Agent-Generated Workspace Resource Filling**；
- `test/acceptance/v4-full-usability.contract.test.ts` 仍固定检查 `v4-real-path-partial-coverage-2026-06-08.md` 里的：
  - `CLI pi-backed workflow spine smoke: PASS`
  - `Canonical NovelFabric business workspace coverage: incomplete`

这代表仓库文档 / contract 语义层面，当前仍是：

- foundation 已归档；
- G-01 active gap 还开着；
- 真实状态仍是 partial coverage，而不是 closeout evidence exists。

### 3.5 第五层 blocker：还没有 G-01 closeout acceptance report

`docs/qa/` 下未找到任何 G-01 closeout acceptance report；只有模板要求。

而 handoff / QA 文档明确要求 closeout 证据至少记录：

- commit SHA
- workspace fixture
- workflow job id
- pi session id / event trace
- context-pack hashes
- proposal / artifact paths
- audit JSONL
- final chapter / report files
- Playwright trace / screenshot

在这份报告缺失的情况下，G-01 还没有完整收口证据。

---

## 4. 对“当前工作树离 G-01 closeout 还差什么”的直接判断

如果只按这次验证结果做最直接判断，当前还差至少四类事项：

1. **把 closeout 相关 workflow 测试修绿**
   - 先让 `test/workflow/index.test.ts` 当前 2 个失败用例稳定通过。

2. **把 `import.semantic` 证据链补齐到 verify 可接受**
   - agent task result evidence
   - semantic import artifact validity
   - required citations / source anchors / source hash / context-pack linkage

3. **过格式门禁**
   - `src/workflow/index.ts`
   - `test/workflow/index.test.ts`

4. **把仓库状态从 active gap / partial coverage 推进到 closeout evidence**
   - 更新 acceptance / contract / gap 状态
   - 新增真实 closeout acceptance report
   - 给出 real-path evidence，而不只是测试内或代码内的启发式完整性检查

---

## 5. 风险与备注

### 5.1 当前工作树不是干净树

`git status --short` 显示工作树已有大量未提交改动，且不只限于 G-01 相关文件。本报告只对本次要求的三条命令与 closeout 状态做只读验证，不对其他改动面做正确性背书。

### 5.2 本次验证不包含更重门禁

按你的要求，本次只执行并汇报：

- `npm run typecheck`
- `npm test -- test/workflow/index.test.ts`
- `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`

未额外执行：

- `npm run test:acceptance`
- `npm run test:contracts`
- `npm run test:e2e:workflow`
- `npm run test:pi-acceptance`
- `npm run build`
- `npm run web:build`

因此当前判断已经足以说明“未 closeout”，但还不是全量回归结论。

---

## 6. 最终判断

**当前工作树上的 G-01 第三刀仍未 closeout。**

最直接证据：

- Typecheck 绿；
- 但 `test/workflow/index.test.ts` 仍有 2 个 closeout 相关失败；
- `src/workflow/index.ts` 与 `test/workflow/index.test.ts` 仍未通过 Prettier；
- QA / contract / acceptance report 层面仍停留在 active gap / partial coverage，而不是 closeout completed。

如果要进入 G-01 closeout 可宣称状态，至少需要先把 **workflow closeout 红测 + semantic import evidence 自洽 + 格式门禁 + 文档/acceptance evidence 收口** 这四件事补齐。