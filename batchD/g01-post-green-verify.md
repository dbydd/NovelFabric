# G-01 post-green 只读验证报告

日期：2026-06-16

## 范围

按要求只读验证当前工作树上的 G-01 最新状态；未改业务代码。仅新增本报告文件：`batchD/g01-post-green-verify.md`。

## 实际执行命令

1. `npm run typecheck`
2. `npm test -- test/workflow/index.test.ts`
3. `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`

补充：第 2 条命令先跑了一次，120 秒超时；随后原样重跑并放宽工具超时到 600 秒，仍未完成。

---

## 1) `npm run typecheck`

结果：**PASS**

输出：

```text
> novelfabric@0.1.0 typecheck
> tsc -p tsconfig.json --noEmit
```

结论：当前 `src/workflow/index.ts` 所在 TS 面没有出现类型门禁红灯。

---

## 2) `npm test -- test/workflow/index.test.ts`

结果：**未绿；两次都超时**

第一次：120 秒超时。

第二次：600 秒超时。

输出核心片段：

```text
> novelfabric@0.1.0 test
> vitest run --passWithNoTests test/workflow/index.test.ts

 RUN  v4.1.8 /Users/dbydd/vibe-agent-working-dir/git-projects/NovelFabric

Command timed out after 600 seconds
```

### 只读判断

这意味着当前 **G-01 的聚焦 workflow 测试文件无法在可接受时间内完成验证**。即使它未明确打印 assertion failure，**从稳定性和 closeout 角度仍不能算绿**：

- 该焦点测试文件不是快速、稳定、可复验的绿色门禁；
- 在本次验证里，它连“跑完”都做不到，更不能作为“代码已稳定”的证据。

### 为什么这很关键

只读检查 `test/workflow/index.test.ts` 可见，这个文件当前包含明显的重型 real-LLM / 重试 / 收敛等待逻辑：

- `REAL_LLM_STAGE_ATTEMPTS = 4`（`test/workflow/index.test.ts:98`）
- `stepWorkflowWithRealLlmRetry(...)`（`test/workflow/index.test.ts:145`）
- `verifyWorkflowWithWritingCloseoutStabilization(...)`（`test/workflow/index.test.ts:182`）
- 关键用例 `"executes generated writing context through a workflow pi-task stage"`（`test/workflow/index.test.ts:949`）

并且该关键用例本身还带了很长的测试超时：

- `}, 480000);`（同用例尾部，8 分钟级别）

这和本次 600 秒仍未完成的现象是吻合的：**当前测试面不是“已稳定绿”，而是“仍然很重，且本次没有跑完”。**

### 额外只读发现：closeout 覆盖仍带测试造景痕迹

同一用例里，测试在 `writing.apply` 之前会手工写入/注册多类 canonical card 资源：

- `workflow closeout fixture character card`（`test/workflow/index.test.ts:1081`）
- `workflow closeout fixture rule card`（`:1088`）
- `workflow closeout fixture scene card`（`:1095`）
- `workflow closeout fixture world card`（`:1102`）
- 并手工把这些 artifact 追加进 `.novelfabric/jobs/.../artifacts.json`（`:1147`）

这说明即使代码里已经有 closeout 相关接线，**当前 closeout 证明仍部分依赖测试补景，而不是 workflow 自然产出的全链路自证**。这会削弱“G-01 已稳定 closeout”的说服力。

---

## 3) `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`

结果：**PASS**

输出：

```text
Checking formatting...
All matched files use Prettier code style!
```

结论：当前这两个文件没有格式门禁问题。

---

## 对 G-01 代码侧是否已稳定的判断

结论：**不能判定为已稳定。**

理由分两层：

1. **门禁结果层**
   - `typecheck` 绿；
   - `prettier --check` 绿；
   - 但最关键的聚焦 workflow 测试文件 **没有完成**，两次都超时。

2. **测试设计层**
   - 焦点测试文件强依赖 real-LLM 重试与长等待；
   - 关键 closeout 用例仍存在测试手工补 canonical card / artifact manifest 的造景；
   - 因此即使局部实现已经前进，也还不足以把 G-01 说成“代码侧已稳定收口”。

更准确的表述是：

> **当前 G-01 看起来已经有 closeout 方向代码，但还没有稳定到可用聚焦验证直接证明其收口。**

---

## 从 closeout 角度还缺什么

### A. QA 主文档仍把该问题视为 active gap

`docs/qa/v4-full-usability-acceptance.md:53` 仍明确写着：

- `## 8. Fresh Active Gap: Agent-Generated Workspace Resource Filling`

并且 `:65` 仍写明：

- `This gap must stay open until a real-path run produces canonical workspace resources with substantive content, source citations, and model-run evidence.`

这说明从 QA 主口径看，**G-01 还没关账**。

### B. acceptance contract 仍锁定“partial coverage”历史态

`test/acceptance/v4-full-usability.contract.test.ts:109-120` 当前仍固定检查：

- archive note 含 `Canonical NovelFabric business workspace coverage: incomplete`
- QA 文档含 `agent-generated workspace resource filling`

对应 archive 本身 `docs/architecture/archive/v4-real-path-partial-coverage-2026-06-08.md:36` 仍写着：

- `Canonical NovelFabric business workspace coverage: incomplete`

且 `:50` 仍强调：

- active gap ledger 必须继续跟踪 canonical resource materialization

这表示**仓库契约层尚未切换到“G-01 已 closeout”状态**。

### C. 缺正式的 G-01 acceptance report

我检索：

- `find docs/qa '**/*g01*'`

结果：**No files found matching pattern**

也就是 `docs/qa/` 下当前没有可指认的 G-01 closeout acceptance report。结合 `docs/qa/v4-full-usability-acceptance.md:184` 对 full acceptance report 字段的要求，**closeout 证据归档仍缺失**。

### D. 代码实现虽有 closeoutCoverage / closeout artifact 接线，但“真实通过证据”还不够

只读 `src/workflow/index.ts` 可确认当前已经有：

- `closeoutCoverage` / `WorkflowCloseoutCoverageEntry`（`src/workflow/index.ts:261, 264`）
- `collectWorkflowCloseoutCoverage(...)`（`:934`）
- `closeoutCoverageIssues(...)`（`:984`）
- `materializeWorkflowCloseoutArtifacts(...)`（`:2362`）
- `writing.apply` 阶段会接入该 closeout 物化（`:1777`）

这说明实现方向不是空白；但因为本次焦点测试文件跑不完，且关键用例还依赖测试手工补卡片/manifest，**现阶段仍缺少“真实 workflow 自然完成 closeout 覆盖并稳定通过”的硬证据。**

### E. `verify:full` 也还不是 G-01 closeout 的充分替代证据

`package.json` 里当前：

- `verify:full` 包含 `typecheck/lint/test:runtime/test:contracts/test:acceptance/build/web:build/format:check/test:e2e/test:e2e:workflow`
- **不包含** `test:pi-acceptance`

而 `batchC/g01-closeout-handoff.md` 明确把 real LLM evidence 视为 G-01 closeout 的硬要求之一。也就是说，**即使未来 `verify:full` 绿了，也不能自动等于 G-01 closeout 完成。**

---

## 综合结论

### 代码侧是否已稳定？

**否。**

最直接证据就是：

- `npm run typecheck`：绿
- `npx prettier --check ...`：绿
- `npm test -- test/workflow/index.test.ts`：**600 秒内仍未完成**

这不足以支持“G-01 已稳定”。

### 从 closeout 角度还缺什么？

至少还缺：

1. **让 `test/workflow/index.test.ts` 稳定、可完成、可复验地全绿**；
2. **减少/消除关键 closeout 用例对测试手工补 canonical card / artifact manifest 的依赖**；
3. **把 QA / contract / archive 文档从 active gap / partial coverage 状态切到真正 closeout 状态**；
4. **落一份正式的 G-01 acceptance report 到 `docs/qa/`**；
5. **补齐 real-LLM closeout 证据链，而不是只靠 repo-local deterministic / fixture-level 通过。**

---

## 本次验证的附加环境事实

- 当前工作树 `git status --short` 显示存在大量已修改与未跟踪文件，不只限于 G-01 相关面。
- 本报告只对本次要求的三条命令、相关测试/文档只读检查，以及 G-01 closeout 判断负责；**不对其他改动面做正确性背书**。
