# G-01 closeout handoff（最小可执行版）

> 目标：为下一轮**单写者**提供一个最小、可落地、可验证的 G-01 收口实施包。本文只定义 closeout 主路径、改动面、验证链与证据要求；**不要求回头重做已收口的 G-02 / G-05 / G-06 / G-07 / G-09 / G-10，也不把 ReportAgent 或更大 Story systems 新功能塞进来**。

---

## 0. 已确认前置条件

以下前置已经收口，可直接当作 G-01 closeout 的既有基础：

- G-02 / G-05 / G-06 / G-10 已在 Batch A 收口：fixture、canonical layout、knowledge capability wiring、verify 入口已对齐（`batchA/closure-review.md:7-18`）。
- G-07 已收口：`runtime materialize` 已真实写入 workflow/acceptance model-role skeleton，`test:pi-acceptance` 的模型角色前置已不再是 repo 内 blocker（`batchB/g07-review.md:2-10`）。
- G-09 已收口：external swarm golden fixtures 与最小 artifact 集一致性已补齐，但它**不是**本次 G-01 closeout 的实施面（`batchB/g09-review.md:2-10`）。
- G-03 最小安全修复已收口：`memory recall` 默认只读 own + shared，不再默认扫 `memory/chapters` / `memory/branches`，并暴露 `deniedCount` / `redactedCount`（`batchC/g03-review.md:5-21`）。
- G-04a blocker fix 已收口：`simulation.context-pack` 已有 actor↔agent 授权校验，且现有 pack 已至少包含 `currentTimeline`、`recentSessionEvidence`、`knowledgeEvidence`、`authorizedMemoryEvidence`、`relevantEntities`、`latestTurns`（`batchC/g04a-blocker-review.md:2-10`）。

**结论：** G-01 现在不应再被拆回“先修权限/先修 context-pack”大包；应直接进入 **canonical resource filling closeout**。

---

## 1. G-01 现在最小还缺什么

根据 turn1 gaps、active gap 文档与 QA 契约，G-01 仍未收口的核心不是 foundation，而是：

1. **缺 canonical business completeness 证据**：当前真实状态仍被明确标记为“workflow spine + partial artifacts”，不是 full business completeness（`docs/reviews/turn1_gaps.md:81-105`; `docs/architecture/archive/v4-real-path-partial-coverage-2026-06-08.md:5-28`）。
2. **缺对 canonical 资源面的实质填充**：active gap 明确要求至少覆盖 `cards/characters|rules|scenes|world`、`memory/global|chapters|agents`、`timeline/branches`、`simulation/turns|logs`、`writing/chapters`，并且这些内容必须来自 model-backed task 或 proposal/apply，而不是 deterministic core projection（`docs/architecture/v4-canonical-resource-materialization-gap.md:26-44,66-76,95-105`）。
3. **缺 closeout 级 acceptance 断言**：现有 `workflow verify` 会验证 pi-task evidence 与 domain artifact hash/validation，但并不会直接证明 canonical 目录已经被 substantive content 填满（`src/workflow/index.ts:2208-2404`）。
4. **缺一份真实 acceptance report**：QA 明确要求 full acceptance report 记录 commit、job id、pi session、context-pack hashes、proposal/artifact paths、audit JSONL、final chapter/report files、Playwright trace（`docs/qa/v4-full-usability-acceptance.md:182-198`; `docs/qa/templates/acceptance-report.md:1-33`）。

### 1.1 本轮不应把“还缺什么”扩大成这些内容

以下内容**不属于**本次 G-01 最小 closeout 缺口：

- 不回头重做 G-02 / G-05 / G-06 / G-07 / G-09 / G-10。
- 不新增更完整的 G-04 大包（尤其不做新的 ReportAgent 能力扩张）。
- 不把 recall metadata / redaction 细化继续扩大成新一轮 G-03 返工；当前最小安全边界已足够支撑 closeout（`batchC/g03-review.md:16-21`）。
- 不做 timeline 新命令面；当前 `timeline` CLI 明确仍不暴露 deterministic materialization 命令（`src/commands/timeline.ts:3-8`）。

---

## 2. closeout 主路径：选哪条真实 workflow / acceptance 路径最合适

### 2.1 推荐主路径

**采用现有 `workflow` 主线 + browser source workflow 作为收口主路径**：

```text
fixtures/acceptance/test_novel.txt
  -> workflow plan/start/step
  -> import.semantic
  -> cards.propose/cards.apply
  -> knowledge.rebuild
  -> simulation.session.create
  -> simulation.context-pack
  -> swarm.task.create (+ applySwarmOutput + simulation log append)
  -> report.task.create
  -> writing.context-pack
  -> writing.draft
  -> writing.apply
  -> writing.review
  -> workflow verify
  -> test:e2e:workflow + acceptance report
```

### 2.2 为什么这条路径最适合 closeout

1. **代码面已存在完整 stage spine**，且 pi-task 与 deterministic stage 的边界已经定义清楚（`src/workflow/index.ts:306-416`）。
2. **现有 workflow 已能产出真实 canonical 写入的关键一段**：
   - `cards.apply` 写 canonical `cards/...`（`src/workflow/index.ts:1185-1203`）；
   - `swarm.task.create` 已 materialize + apply 到 `simulation/rounds/...`、`simulation turn`、`simulation/logs/...`（`src/workflow/index.ts:1313-1435`）；
   - `report.task.create` 已 materialize `reports/...` artifact（`src/workflow/index.ts:1437-1492`）；
   - `writing.apply` 已写 canonical `writing/chapters/<session>.md`（`src/workflow/index.ts:1572-1585`）。
3. **现有 browser acceptance 已绑定这条主路径**，不需要另起新 UI 流程；`test/e2e/source-workflow.spec.ts` 已用 `fixtures/acceptance/test_novel.txt` 通过可见控件驱动 workflow，并检查 `swarm-output` / `report-artifact` / `writing-draft`（`test/e2e/source-workflow.spec.ts:24-121`）。
4. **QA 契约也把这个 active gap 的收口条件定义在 workflow + browser completeness 上**，而不是单独的 isolated service 路径（`docs/qa/v4-full-usability-acceptance.md:65-73,240-257`）。

### 2.3 为什么不选别的主路径

- **不选只做 service/unit tests**：因为 active gap 明确要求 real-path run 与 model-run evidence，单元测试不足以关 gap（`docs/architecture/v4-canonical-resource-materialization-gap.md:66-76,95-105`）。
- **不选只做 Playwright UI 断言**：现有文档明确指出 heavier browser gate 仍不足以单独证明 full business completeness，必须结合 CLI / workflow / evidence report（`docs/qa/v4-full-usability-acceptance.md:240-257`）。
- **不选 external swarm 或新 report workflow**：会把 closeout 范围扩张到 G-09 或新的 ReportAgent 语义面，不符合最小 closeout。

---

## 3. 下一轮需要改哪些文件 / 测试 / 验收文档

> 这里只列**建议最小改动面**。单写者可以微调文件名，但不要扩张到无关模块。

### 3.1 代码实现（最小必要面）

1. **`src/workflow/index.ts`**
   - 核心 closeout 实现主位。
   - 需要补的不是新大功能，而是让 workflow 主路径能**把 canonical resources 真正填满到 active gap 要求的最小面**，并在 `verify` 或 closeout 相关断言中体现 completeness。
   - 最关键的缺口候选：
     - 当前 workflow 已覆盖 `cards`、`simulation/logs|turns`、`writing/chapters`，但**没有显式 canonical `memory/chapters` / `timeline/branches` 的落盘闭环**；
     - `memory/global` 现有 proposal/apply 服务可用，但 workflow 主线未接入；
     - `memory/agents` 可能仍依赖 swarm/agent 私有路径的间接副产物，需要明确是否已有充足落盘，否则需最小补位。

2. **若需要新增最小 shared-memory 接线，则只在已有路径上补：**
   - `src/memory/service.ts`（如果需要扩已有 proposal/apply 的最小验证，不另开新语义系统）
   - **不要**新开“timeline materializer”或新的 story engine 文件。

3. **如必须新增 timeline/proposal 的最小共享服务，建议只新增一个极小服务文件**
   - 前提：只有在确认现有路径无法把 `timeline/branches` 做成 proposal/apply 证据链时才做。
   - 目标只能是：**让 closeout 主路径有一份 citation/provenance-backed timeline branch artifact**。
   - 不要发展成新命令族/新系统。

### 3.2 测试

1. **`test/workflow/index.test.ts`**
   - 必改。
   - 新增/扩展 real-path acceptance case，断言 workflow 全路径后：
     - canonical cards 不只存在 artifact，而是覆盖到目标子目录；
     - `simulation/turns` / `simulation/logs` 有 substantive content；
     - `writing/chapters` 经过 `writing.apply` 后非空且带 provenance；
     - `memory/*` / `timeline/branches/*` 至少达到 G-01 closeout 选定的最小覆盖面；
     - `verifyWorkflow()` 或新增 closeout validator 对这些资源缺失会失败。

2. **`test/cli/workflow.test.ts`**
   - 建议补一条最小 CLI guard：`workflow verify` 或新增 closeout 相关输出不只返回 generic valid，而能暴露 completeness 结果。

3. **`test/acceptance/v4-full-usability.contract.test.ts`**
   - 必改。
   - 目前这里只检查 archive/fixture/template 存在性与 partial-coverage archive（`test/acceptance/v4-full-usability.contract.test.ts:109-149`）。
   - Closeout 后应把对 G-01 的 contract 从“partial coverage archived”提升为“active gap closeout evidence exists / no stale partial-only wording”。
   - 注意：**不要把已归档 foundation contract 改回 todo。**

4. **`test/e2e/source-workflow.spec.ts`**
   - 建议最小增强，不重写。
   - 当前只检查 workflow 完成、verify 通过、artifact list 显示、可打开 `writing-draft`（`test/e2e/source-workflow.spec.ts:94-121`）。
   - closeout 后应至少再补一层 UI 可见 completeness 证据：
     - 能看到或打开 canonical chapter / relevant card / simulation artifact；
     - 或在 verify panel / artifact list 中显示 closeout 级完整性标志。
   - 不要求把 UI 覆盖扩张成 `CODEX_INFO.md` 里完整 10 步大闭环的超集。

### 3.3 验收文档 / 证据文档

1. **`docs/qa/v4-full-usability-acceptance.md`**
   - 必改。
   - 需要把 `Fresh Active Gap: Agent-Generated Workspace Resource Filling` 的状态从 active 改为 closeout / archived，或至少新增“G-01 closeout completed”记录与新的证据指针。

2. **`docs/architecture/v4-canonical-resource-materialization-gap.md`**
   - 必改。
   - active gap closeout 后要么归档，要么把当前文档状态切成 closed/archived，并指出采用的 real-path 与具体验证标准已兑现。

3. **新增一份 acceptance report**
   - 建议放到 `docs/qa/` 下，例如：
     - `docs/qa/v4-g01-closeout-acceptance-<date>.md`
   - 格式按模板 `docs/qa/templates/acceptance-report.md`（`docs/qa/templates/acceptance-report.md:1-33`）。

4. **必要时新增/更新 archive note**
   - 现有 partial-only 证据归档在 `docs/architecture/archive/v4-real-path-partial-coverage-2026-06-08.md`（`...:5-28`）。
   - closeout 后可新增一份 full closeout archive，不要覆盖旧 partial archive 的历史事实。

---

## 4. 本轮必须跑的最小验证链

> 目标是“最小但足够关闭 G-01”，不是把全仓所有历史债都重新清一遍。

### 4.1 本地代码 / 回归门禁

至少跑：

```bash
npm run typecheck
npm run test:acceptance
npm run test:contracts
npm run test:e2e:workflow
npm run test:pi-acceptance
```

### 4.2 若本轮改了 workflow / browser / docs 之外的 TS 面，补跑

建议一并跑：

```bash
npm run lint
npm run build
npm run web:build
```

### 4.3 不建议把这次 closeout 最小链绑定到的命令

以下命令可作为更强证据，但**不是 closeout 最小链硬门槛**，除非实现面确实碰到了对应区域：

```bash
npm test
npm run verify:full
npm run test:e2e
npm run test:runtime
```

原因：

- `verify:full` 当前不包含 `test:pi-acceptance`，而 G-01 closeout 反而必须要 real LLM evidence（`package.json:27-28`; `docs/qa/v4-full-usability-acceptance.md:223-233`）。
- `test:e2e` 是稳定 browser gate，但 closeout 需要的是 heavier workflow browser evidence（`docs/qa/v4-full-usability-acceptance.md:240-244`）。

---

## 5. 本轮必须产出的证据

### 5.1 acceptance report（硬要求）

必须基于模板 `docs/qa/templates/acceptance-report.md` 输出完整报告，至少包含：

- commit SHA
- workspace fixture path
- NovelFabric pi config root
- workflow job id
- pi session id
- event trace path
- tool policy path / allowed tools
- task package path
- context-pack hashes
- proposal/artifact paths
- validation command outputs
- audit JSONL paths
- final chapter/report files
- Playwright trace 或截图

证据来源依据：`docs/qa/v4-full-usability-acceptance.md:182-198`、`docs/qa/templates/acceptance-report.md:1-33`。

### 5.2 artifact / hash / provenance（硬要求）

至少要拿出以下类别的实证：

1. **pi task evidence**
   - `.novelfabric/tasks/<task-id>/result.json`
   - 必须含 runtimeEvidence、非空输出、通过 task output validation（`src/workflow/index.ts:2208-2289`）。

2. **workflow artifact manifest**
   - `.novelfabric/jobs/<job-id>/artifacts.json`
   - 能把 stage -> artifact path -> hash -> kind 串起来。

3. **canonical written resources**
   - 至少一组 cards
   - 至少一组 simulation turn/log
   - 至少一个 canonical chapter
   - 以及 closeout 选定的 memory / timeline 最小覆盖文件

4. **audit**
   - 每个 durable write 对应 audit JSONL path
   - 至少包含 proposal/apply 或 task materialization 的审计链

5. **browser trace**
   - `test:e2e:workflow` 的 trace / screenshot

### 5.3 需要明确写进报告的“资源覆盖表”

建议在 acceptance report 里单列一个表，逐项标注：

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

每项给出：

- path
- hash
- 来源 task/proposal
- validation 结果
- 是否 substantive（非模板/非空）

这样才能真正对齐 active gap 的 `Required Workspace Resources`（`docs/architecture/v4-canonical-resource-materialization-gap.md:26-44`）。

---

## 6. closeout 实施范围：必须明确排除什么，防止 G-01 膨胀

### 6.1 明确排除

1. **不做新的 ReportAgent 功能扩张**
   - 现有 `report.task.create` + materialize + validate 足够当 closeout 证据链的一环（`src/workflow/index.ts:1437-1492`）。
   - 不新增 report kind、不做更复杂 interview/branch-impact/report schema 扩张。

2. **不做更大 Story systems 新功能**
   - 不扩 StoryGraph / StoryRAG 新 schema。
   - 不扩 StorySwarm 新轮次编排。
   - 不新增 soul/rules/world/card 全量接线大包。

3. **不重开 G-03 / G-04 全量包**
   - G-03 当前 residual risk 里的 hit-level metadata 细化，不是本轮 blocker（`batchC/g03-review.md:16-21`）。
   - G-04a 当前 residual risk 里的 soul/rules/world card 更完整 context，不是本轮 blocker（`batchC/g04a-blocker-review.md:20-27`）。

4. **不新增 deterministic timeline engine**
   - `timeline` 当前明确不暴露 deterministic core materialization（`src/commands/timeline.ts:3-8`）。
   - 若必须补 timeline/branches，只能走最小 proposal/apply / task-materialized artifact 路径。

5. **不把 closeout 目标扩大成“所有 canonical 目录都要多文件、多角色、全章节覆盖”**
   - G-01 closeout 的要求是“证明 canonical resource filling 已闭环”，不是把整本书的所有角色/规则/世界/分支一次做满。
   - 每个 required directory **至少一份 substantive、带 citation/provenance 的代表性落盘**即可作为最小 closeout 证据。

### 6.2 允许的最小策略

允许采用“**单 workflow job + 单 canonical fixture + 单 acceptance report**”完成 closeout，只要它满足：

- 资源面覆盖完整；
- 所有语义内容有 model-backed task / proposal provenance；
- browser 与 CLI 两侧证据都齐；
- 文档状态从 active gap 切为 closed/archived。

---

## 7. 建议的单写者执行顺序

1. **先读现有 workflow 与 active gap 文档**
   - `src/workflow/index.ts`
   - `docs/architecture/v4-canonical-resource-materialization-gap.md`
   - `docs/qa/v4-full-usability-acceptance.md`

2. **先确认 workflow 当前缺的 canonical 资源最小面**
   - 重点核对 memory / timeline 是否仍缺闭环；
   - 不要先乱补 UI。

3. **只在 workflow 主线路径补最小 canonical resource closeout**
   - 优先复用已有 proposal/apply 与 task materialization。

4. **先补 `test/workflow/index.test.ts` 的 closeout 断言**
   - 再补 CLI / contract / e2e 最小增强。

5. **跑最小验证链**
   - `typecheck`
   - `test:acceptance`
   - `test:contracts`
   - `test:e2e:workflow`
   - `test:pi-acceptance`

6. **最后更新 gap/QA 文档并产出 acceptance report**
   - 不要反过来先改文档宣称收口。

---

## 8. 单写者完成定义（DoD）

下一轮可以宣称 G-01 closeout 完成，必须同时满足：

1. active gap 不再只是“partial coverage”；
2. `fixtures/acceptance/test_novel.txt` 真实 workflow 路径产出了 canonical closeout 所需资源面；
3. 这些资源带 citation / sourceAnchors / provenance / audit / hash；
4. `test:pi-acceptance` 通过，证明不是空内容假阳性；
5. `test:e2e:workflow` 通过，证明 browser 可见控件路径仍成立；
6. acceptance report 落地，且字段完整；
7. 文档从 active gap 状态切到 closeout / archive；
8. 没有把范围扩大成新的 G-04/ReportAgent/Story systems 大包。

---

## 9. 一句话 handoff

**把 G-01 当成“基于现有 workflow 主线，补齐 canonical resources 最小覆盖 + completeness 断言 + acceptance report”的收口包，而不是再开一轮 story systems 新功能开发。**
