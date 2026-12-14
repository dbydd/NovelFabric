# G-01 post-F 只读验证报告

日期：2026-06-16

## 结论摘要

当前工作树上的 G-01 **代码侧还不能认为已稳定，更不能 closeout**。

本次按要求只读执行了 3 个命令，结果是：

1. `npm run typecheck` ✅ 通过
2. `npm test -- test/workflow/index.test.ts` ❌ 失败
3. `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts` ✅ 通过

最关键的 blocker 很直接：**G-01 对应的聚焦 workflow 测试文件当前不是全绿**。既然 `test/workflow/index.test.ts` 仍然失败，就不能说 G-01 代码面已经收稳。

另外，结合仓库内 QA / gap / contract 文档现状，**即使代码测试此刻全绿，当前也仍缺少若干非代码 closeout 证据**：active gap 还开着、contract 仍明确接受“partial coverage”历史态、`docs/qa/` 下没有 G-01 closeout acceptance report、也没有本轮要求的 browser / pi-backed 完整收口证据指针。

---

## 本次执行命令与结果

### 1) `npm run typecheck`

命令：

```bash
npm run typecheck
```

结果：**通过**。

输出：

```text
> novelfabric@0.1.0 typecheck
> tsc -p tsconfig.json --noEmit
```

判断：

- 说明当前工作树在 TypeScript 类型层面没有立即暴露错误。
- 但这**不能**替代 workflow closeout 行为稳定性证明。

---

### 2) `npm test -- test/workflow/index.test.ts`

命令：

```bash
npm test -- test/workflow/index.test.ts
```

结果：**失败**。

关键信息：

```text
FAIL  test/workflow/index.test.ts > workflow acceptance state machine > executes generated report context through a workflow pi-task stage
Error: Test timed out in 420000ms.
```

Vitest 摘要：

```text
Test Files  1 failed (1)
     Tests  1 failed | 15 passed (16)
  Duration  1197.55s
```

失败定位：

- 失败用例：`executes generated report context through a workflow pi-task stage`
- 报错位置：`test/workflow/index.test.ts:851`
- 当前该用例 timeout 已是 `420000`
- 实际超时发生在 `429402ms`

我额外核对了测试文件中的 timeout 常量，当前工作树确实是：

- `executes generated report context through a workflow pi-task stage` → `420000`
- `executes generated writing context through a workflow pi-task stage` → `1020000`

这与 `batchD/g01-seventh-cut-f-result.md` 中“只上调 timeout、并宣称该测试文件已通过”的记录相比，**当前工作树最新重跑结果并不支持“已稳定”判断**。至少就现在这棵树而言，report context 这条 real-LLM/workflow 长测仍会打穿现有 timeout 门限。

判断：

- G-01 代码侧**未稳定**。
- 失败不是格式问题，也不是 typecheck 问题，而是**核心聚焦 workflow 长测仍红**。
- 从 closeout 视角，这已经足够阻断“代码已收口”的说法。

---

### 3) `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`

命令：

```bash
npx prettier --check src/workflow/index.ts test/workflow/index.test.ts
```

结果：**通过**。

输出：

```text
Checking formatting...
All matched files use Prettier code style!
```

判断：

- 当前 `src/workflow/index.ts` 与 `test/workflow/index.test.ts` 的格式门禁已过。
- 因此本轮最直接的问题**不是格式**，而是 workflow 真实测试稳定性。

---

## 对 G-01 代码侧稳定性的判断

### 已证实的正面事实

1. **类型检查通过**：说明 TS 静态面没有明显破损。
2. **Prettier 检查通过**：说明此前格式 blocker 当前已消失。
3. `test/workflow/index.test.ts` 中与 post-F 相关的 timeout 调整已实际存在：
   - report context = `420000`
   - writing context = `1020000`

### 已证实的 blocker

1. **G-01 聚焦 workflow 测试文件当前仍失败**。
2. 失败打在 **report context real-LLM / pi-task workflow 长测** 上，而不是无关边角用例。
3. 这意味着当前“仅靠提高 timeout”这条稳定化手段，**至少对 report context 还不够**。

### 代码侧结论

**当前不能把 G-01 代码侧判定为已稳定。**

更准确地说：

- 代码面相比更早期状态已有进展；
- 但在“最新工作树 + 当前环境 + 用户指定聚焦测试”下，核心 workflow 测试仍红；
- 因此最多只能说“部分收敛、未稳定收口”，不能说已经达到 closeout 级代码稳定性。

---

## 还缺哪些非代码证据，才能真正 closeout

下面这些不是我这次额外新要求，而是仓库内 handoff / QA / gap / contract 文档本身已经写明的 closeout 证据要求。当前它们仍未完成或未落盘到可指认状态。

### 1) QA 文档仍把 G-01 视为 active gap，而不是已关闭

证据：`docs/qa/v4-full-usability-acceptance.md`

当前仍写着：

- `## 8. Fresh Active Gap: Agent-Generated Workspace Resource Filling`
- `This gap must stay open until a real-path run produces canonical workspace resources with substantive content, source citations, and model-run evidence.`

这说明从项目 QA 主文档口径看，**G-01 还在 open 状态**。

### 2) gap 架构文档仍明确写着“此 gap 保持打开”

证据：`docs/architecture/v4-canonical-resource-materialization-gap.md`

当前仍写着：

- `This gap stays open until a real path run proves ...`

且它仍把以下 canonical 目录列为 closeout 目标覆盖面：

- `cards/characters/`
- `cards/rules/`
- `cards/scenes/`
- `cards/world/`
- `memory/global/`
- `memory/chapters/`
- `memory/agents/`
- `timeline/branches/`
- `simulation/turns/`
- `simulation/logs/`
- `writing/chapters/`

也就是说，**架构层没有把 G-01 标记为 closed/archived**。

### 3) contract 仍然接受“partial coverage”历史态，而不是 closeout 完成态

证据：`test/acceptance/v4-full-usability.contract.test.ts`

当前断言仍明确检查：

```text
Canonical NovelFabric business workspace coverage: incomplete
```

并且仍只要求 acceptance 文档中包含：

```text
agent-generated workspace resource filling
```

这说明 contract 层面还没有升级为：

- active gap 已关闭；
- closeout evidence exists；
- 不再以 partial coverage 为当前有效状态。

### 4) `docs/qa/` 下没有 G-01 closeout acceptance report

我检索了：

```bash
find docs/qa -name '*g01*'
```

结果：**无匹配文件**。

这意味着目前仓库里**没有**可指认的 G-01 closeout acceptance report。

而 handoff / QA 文档要求这份报告至少应包含：

- commit SHA
- workspace fixture path
- workflow job id
- pi session id / event trace path
- allowed tool policy
- context-pack hashes
- proposal / artifact paths
- validation command outputs
- audit JSONL paths
- final chapter / report files
- Playwright trace 或截图

这些都属于“真正 closeout”必须落盘的非代码证据。

### 5) 缺 browser / Playwright 的完整收口证据

`docs/qa/v4-full-usability-acceptance.md` 仍要求：

- `Playwright screenshots or trace for browser runs.`

也就是说，closeout 不只是 CLI / 单测通过，还需要**browser-only 路径**的证据归档。

本次用户只要求跑 3 个命令，所以我没有额外跑：

- `npm run test:e2e:workflow`

但从 closeout 证据标准看，这类 browser evidence 目前仍**没有在 G-01 acceptance report 中落盘给出**。

### 6) 缺 pi-backed real-path acceptance evidence 的归档

按 `batchC/g01-closeout-handoff.md`，G-01 最小 closeout 验证链至少包含：

- `npm run typecheck`
- `npm run test:acceptance`
- `npm run test:contracts`
- `npm run test:e2e:workflow`
- `npm run test:pi-acceptance`

本次任务只要求跑 3 条命令，因此我**没有替用户补跑这些更重门禁**。

但从 closeout 判断角度，当前仍缺的是：

- 这些门禁的最新通过证据；
- 与之对应的 acceptance report / trace / artifact / audit 链接；
- 一个能把 CLI、browser、pi-task、canonical resources、audit 串起来的收口文档。

---

## 当前状态的最直接判断

### 是否“代码侧已稳定”？

**否。**

原因不是猜测，而是本次实跑结果：

- `npm run typecheck` 绿；
- `prettier --check` 绿；
- 但 `npm test -- test/workflow/index.test.ts` 红，且红在 G-01 核心 report context 长测上。

所以当前最准确判断是：

> **G-01 已有部分进展，但代码侧还没有稳定到可 closeout 的程度。**

### 是否“只差文档证据，不差代码了”？

**也不是。**

因为当前既有：

- **代码 blocker**：workflow 聚焦测试仍失败；
- **非代码 blocker**：active gap 仍开、contract 仍锚定 partial coverage、acceptance report 缺失、browser/pi-backed closeout evidence 缺失。

也就是说，G-01 现在是**代码与证据两侧都没完全收口**。

---

## 补充观察

### 1) 当前工作树不是干净树

`git status --short` 显示当前工作树存在大量已修改与未跟踪文件，不只限于 G-01 面。本报告只对用户指定的 3 个命令与 G-01 closeout 判断负责，不对其他改动面做正确性背书。

### 2) 本次是“当前工作树最新状态”的只读验证

本报告优先以**当前重跑结果**为准，而不是沿用之前结果文件中的结论。即使历史记录里曾有“该测试文件已通过”的一次性结果，**当前树上重新执行失败，就不能判定为稳定**。

---

## 最终结论

**当前工作树上的 G-01 还不能 closeout。**

最直接证据：

1. `npm run typecheck` 通过；
2. `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts` 通过；
3. 但 `npm test -- test/workflow/index.test.ts` 失败，失败用例为 `executes generated report context through a workflow pi-task stage`，并在 `420000ms` timeout 下超时。

因此，当前最新状态只能得出：

- **代码侧：未稳定**；
- **closeout 证据侧：也未完成**。

真正要进入 G-01 closeout，可见还至少缺：

- 把 `test/workflow/index.test.ts` 重新收稳到全绿；
- 把 QA active gap 从 open 改到 closeout / archived；
- 把 contract 从“partial coverage archived”升级到“closeout evidence exists”；
- 补一份正式的 G-01 acceptance report；
- 归档 browser/Playwright trace 与 pi-backed real-path acceptance 证据。
