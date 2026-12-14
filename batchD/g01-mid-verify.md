# G-01 第一刀中途只读验证报告

日期：2026-06-15
工作区：`/Users/dbydd/vibe-agent-working-dir/git-projects/NovelFabric`
验证性质：**只读验证，未修改现有源码/文档；仅新增本报告文件**

## 结论摘要

当前工作树上的 G-01 第一刀**还不能 closeout**。

本轮按要求执行的 3 个命令结果为：

1. `npm run typecheck` ✅ 通过
2. `npm test -- test/workflow/index.test.ts` ❌ 失败（15 个测试里 2 个失败）
3. `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts` ❌ 失败（2 个文件格式不符合 Prettier）

结合代码与测试现状看，当前第一刀已经把 **workflow verify 的 closeout coverage 骨架**加进了 `src/workflow/index.ts`，并在 `test/workflow/index.test.ts` 里补了 closeout 方向断言；但实现仍停在**测试用手工补文件**与**artifact/coverage 证据接线不完整**的中间状态，距离 G-01 closeout 还差一段。

---

## 1. 执行命令与原始结果

### 1.1 `npm run typecheck`

命令：

```bash
npm run typecheck
```

结果：**通过**

输出要点：

```text
> novelfabric@0.1.0 typecheck
> tsc -p tsconfig.json --noEmit
```

未见 TS 报错。

### 1.2 `npm test -- test/workflow/index.test.ts`

命令：

```bash
npm test -- test/workflow/index.test.ts
```

结果：**失败**

摘要：

```text
❯ test/workflow/index.test.ts (15 tests | 2 failed) 311897ms
  × executes generated writing context through a workflow pi-task stage
  × builds canonical import context pack before proposing cards
```

失败 1：

- 测试：`workflow acceptance state machine > executes generated writing context through a workflow pi-task stage`
- 断言失败位置：`test/workflow/index.test.ts:1114`
- 现象：

```text
AssertionError: expected false to be true
expect(verification.valid).toBe(true)
```

说明：`verifyWorkflow()` 现在返回了 `valid=false`，即新加的 closeout completeness 校验没有被当前测试路径满足。

失败 2：

- 测试：`workflow acceptance state machine > builds canonical import context pack before proposing cards`
- 异常位置：`src/workflow/index.ts:951` 附近，来自 `verifyWorkflow()` 的 closeout coverage 读取
- 现象：

```text
CommandFailure: Path 'cards/world/import-source-imports-normalized-canonical-import-15855-mqf57sq8.txt-for-main_ag.md' does not exist.
```

说明：workflow artifact manifest 里仍记录着一个 world card artifact，但对应文件已被测试删除；`verifyWorkflow()` 在新的 closeout coverage 收集阶段直接读该路径，先抛 `file_not_found`，没有把它转成预期的 `workflow_artifact_unreadable`/closeout issue，导致测试失败方式不符合现有契约。

补充复跑：我还单独跑了两个失败测试，结果一致：

```bash
npx vitest run test/workflow/index.test.ts -t "executes generated writing context through a workflow pi-task stage"
npx vitest run test/workflow/index.test.ts -t "builds canonical import context pack before proposing cards"
```

分别稳定复现上面两类失败。

### 1.3 `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`

命令：

```bash
npx prettier --check src/workflow/index.ts test/workflow/index.test.ts
```

结果：**失败**

输出：

```text
Checking formatting...
[warn] src/workflow/index.ts
[warn] test/workflow/index.test.ts
[warn] Code style issues found in 2 files. Run Prettier with --write to fix.
```

---

## 2. 当前工作树里，G-01 第一刀已经做到什么

基于 `git diff --stat` 与源码阅读，当前第一刀的主要进展是：

### 2.1 已在 `src/workflow/index.ts` 加入 closeout completeness 骨架

可见新增内容包括：

- `verifyWorkflow()` 返回 `closeoutCoverage`
- 新增 `WORKFLOW_CLOSEOUT_RESOURCE_ROOTS`：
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
- 新增：
  - `collectWorkflowCloseoutCoverage()`
  - `closeoutCoverageIssues()`
  - `pathContributesToCloseout()`
  - `isSubstantiveCloseoutContent()`
  - `isNonTemplateCloseoutContent()`
  - `hasCloseoutProvenance()`

这说明第一刀的方向已经对准了 `batchC/g01-closeout-handoff.md` 里说的“canonical resources 最小覆盖 + completeness 断言”。

### 2.2 已在 `test/workflow/index.test.ts` 补了 closeout 断言

新增测试内容不只是看 workflow status，还开始断言：

- `verification.closeoutCoverage` 要覆盖上述 resource roots；
- 每类 evidence 需要：
  - `substantive: true`
  - `nonTemplate: true`
  - `hasProvenance: true`

这也符合 G-01 closeout 预期方向。

### 2.3 但当前测试是“手工写 fixture 文件”在补 coverage

在 `test/workflow/index.test.ts` 中，新增了一串 `writeWorkspaceFile(...)`，手工往以下目录写内容：

- `cards/characters/${jobId}.md`
- `cards/rules/${jobId}.md`
- `cards/scenes/${jobId}.md`
- `cards/world/${jobId}.md`
- `memory/global/${jobId}.md`
- `memory/chapters/${jobId}.md`
- `memory/agents/${jobId}.md`
- `timeline/branches/${jobId}.json`

这说明当前第一刀**还没有把这些资源真正接到 workflow 主线路径里**，而是在测试中临时补文件让 verify 通过。按照 `docs/architecture/v4-canonical-resource-materialization-gap.md` 与 `batchC/g01-closeout-handoff.md`，这还不能算 closeout。

---

## 3. 当前离 G-01 closeout 还差什么

下面按“已证实问题”与“closeout 必需项”分开说。

### 3.1 已证实 blocker A：workflow tests 还没绿

这是最直接的 blocker。

当前 `test/workflow/index.test.ts` 本身就红：

- 一个 case 说明 `verifyWorkflow()` 的 closeout 校验仍判失败；
- 另一个 case 说明 artifact 丢失场景下，新的 closeout coverage 逻辑破坏了原有 `workflow_artifact_unreadable` 契约。

如果连该聚焦测试文件都不绿，G-01 第一刀还处在未稳定状态。

### 3.2 已证实 blocker B：closeout coverage 收集对“已丢失 artifact”不够稳健

从第二个失败看，`collectWorkflowCloseoutCoverage()` 里：

- 它直接从 `runtime.artifacts.items` 里找某个 resource root 下的 artifact；
- 找到后直接 `readWorkspaceFile()`；
- 如果文件已被删，会直接抛异常。

而旧测试预期是：

- `verifyWorkflow()` 返回 `valid=false`
- 并包含 `workflow_artifact_unreadable` issue

也就是说，新的 closeout 收集逻辑还没和既有 verify 错误模型对齐；它目前会把“可报告的问题”变成“直接异常中断”。

### 3.3 已证实 blocker C：G-01 coverage 目前主要靠测试手工补文件，不是 workflow 真实产出

这是 closeout 级 blocker，不只是单测问题。

从测试新增内容可以明确看出：

- `memory/global`
- `memory/chapters`
- `memory/agents`
- `timeline/branches`
- 甚至一部分 cards coverage

当前不是由 workflow stage 自身产出，而是测试代码直接 `writeWorkspaceFile()` 写进去。

这与 active gap 的要求不一致：

- `docs/architecture/v4-canonical-resource-materialization-gap.md`
- `docs/qa/v4-full-usability-acceptance.md`
- `batchC/g01-closeout-handoff.md`

都要求 canonical 语义资源要来自：

- model-backed task，或
- proposal/apply 证据链，或
- 至少 workflow 主线路径的真实可审计产物

而不是测试偷偷塞文件。

### 3.4 已证实 blocker D：格式检查没过

`src/workflow/index.ts` 和 `test/workflow/index.test.ts` 当前都未通过 Prettier。

虽然这不是业务 blocker，但按仓库门禁和 closeout 标准，它是明显未收口信号。

### 3.5 大概率还缺：CLI / contract / browser / docs / acceptance report 一整条收口链

根据 `batchC/g01-closeout-handoff.md`，G-01 closeout 不只是补一个 workflow test：

必需面至少还包括：

1. `test/workflow/index.test.ts` 绿
2. `test/cli/workflow.test.ts` 至少有最小 completeness/verify guard
3. `test/acceptance/v4-full-usability.contract.test.ts` 从 partial wording 过渡到 closeout evidence wording
4. `test/e2e/source-workflow.spec.ts` 至少补最小 UI completeness evidence
5. `docs/qa/v4-full-usability-acceptance.md` 更新 active gap 状态
6. `docs/architecture/v4-canonical-resource-materialization-gap.md` 关闭/归档或显式 closeout
7. 新增 acceptance report（按 `docs/qa/templates/acceptance-report.md`）
8. 还要跑最小验证链：
   - `npm run typecheck`
   - `npm run test:acceptance`
   - `npm run test:contracts`
   - `npm run test:e2e:workflow`
   - `npm run test:pi-acceptance`

就当前工作树来看：

- `package.json` 虽新增了若干脚本/校验相关内容；
- `test/acceptance/v4-full-usability.contract.test.ts` 也有增强；
- `docs/qa/v4-full-usability-acceptance.md` 有改动；

但由于核心 workflow tests 还红，我不能把这些视为 closeout-ready 证据链。

---

## 4. 对“离 G-01 closeout 还差什么”的直接判断

### 4.1 必修复项

1. **让 `test/workflow/index.test.ts` 全绿**
   - 修正 `verifyWorkflow()` 新加 closeout coverage 后的失败原因；
   - 处理 artifact 缺失时的 issue reporting，不要直接异常中断。

2. **把 closeout coverage 从“测试手工补文件”推进到 workflow 主线真实产物/真实证据链**
   - 目前 `memory/*`、`timeline/branches/*` 至少仍未在 workflow 主线路径中自然闭环；
   - 否则只是测试造景，不是 G-01 收口。

3. **Prettier 过关**
   - `src/workflow/index.ts`
   - `test/workflow/index.test.ts`

### 4.2 closeout 前仍需补齐的证据链

即使上面 3 点修完，离 closeout 仍通常还差：

1. `test:acceptance` 通过
2. `test:contracts` 通过
3. `test:e2e:workflow` 通过
4. `test:pi-acceptance` 通过
5. 一份真实 acceptance report 落地
6. gap/QA 文档从 active/partial wording 切到 closeout wording

### 4.3 当前最核心的本质差距

一句话说：

> 现在的第一刀已经把“closeout completeness 检查器”搭出来了，但还没有把“workflow 真正产出并审计完整 canonical resources”这件事做扎实。

也就是说，**离 G-01 closeout 还差的不只是修两个红测，而是把 closeout 资源覆盖从测试拼装，推进到真实 workflow + evidence + docs + acceptance report 的完整闭环。**

---

## 5. 本次只读检查涉及的文件与证据

### 5.1 读取/检查的关键文件

- `PROJECT.md`
- `PRODUCT_SPEC.md`
- `PRODUCT_SPEC_2.md`
- `CODEX_INFO.md`
- `STATE.md`
- `docs/architecture/v4-canonical-resource-materialization-gap.md`
- `docs/qa/v4-full-usability-acceptance.md`
- `batchC/g01-closeout-handoff.md`
- `package.json`
- `src/workflow/index.ts`
- `test/workflow/index.test.ts`
- `test/acceptance/v4-full-usability.contract.test.ts`

### 5.2 执行过的命令

```bash
git status --short
npm run typecheck
npm test -- test/workflow/index.test.ts
npx prettier --check src/workflow/index.ts test/workflow/index.test.ts
npx vitest run test/workflow/index.test.ts -t "executes generated writing context through a workflow pi-task stage"
npx vitest run test/workflow/index.test.ts -t "builds canonical import context pack before proposing cards"
git diff --stat -- src/workflow/index.ts test/workflow/index.test.ts test/acceptance/v4-full-usability.contract.test.ts docs/qa/v4-full-usability-acceptance.md docs/architecture/v4-canonical-resource-materialization-gap.md package.json
git diff -- src/workflow/index.ts test/workflow/index.test.ts test/acceptance/v4-full-usability.contract.test.ts docs/qa/v4-full-usability-acceptance.md docs/architecture/v4-canonical-resource-materialization-gap.md package.json | tail -n 400
```

### 5.3 当前工作树风险

- 工作树本身已存在大量未提交改动，不只限于 G-01 文件面；本报告不对这些无关改动做正确性背书。
- 我未运行更重的 `test:acceptance` / `test:contracts` / `test:e2e:workflow` / `test:pi-acceptance`，因为用户本次只要求跑 3 个指定命令并判断离 closeout 还差什么；但按 handoff 文档，这些仍是 closeout 必需证据链的一部分。

---

## 最终判断

**当前工作树上的 G-01 第一刀属于“方向对了，但还没收稳”。**

距离 G-01 closeout，至少还差：

- workflow 聚焦测试转绿；
- closeout coverage 对 artifact 缺失场景的健壮性；
- 把 memory/timeline 等 canonical coverage 从测试手工补文件转成 workflow 主线真实证据；
- Prettier 通过；
- 以及 handoff 文档要求的 acceptance / contracts / browser / pi evidence / acceptance report / gap 文档收口链。