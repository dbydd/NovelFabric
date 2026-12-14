# NovelFabric turn1 progress review gaps

## Summary

- Date: 2026-06-15
- Scope: 当前仓库主线进度审查（3 个文档对照 reviewer + 3 个盲审 reviewer）
- Inputs:
  - 文档对照：`review_runs/r1-mainline-contract.md` `review_runs/r2-story-systems.md` `review_runs/r3-qa-evidence.md`
  - 盲审：`review_runs/b1-first-contact.md` `review_runs/b2-implementation-coherence.md` `review_runs/b3-validation-loop.md`
- Overall verdict: **yellow**

总体判断：

1. **V4 根目录 TypeScript mono app、CLI 命令面、workspace 服务层、web-safe tools、external swarm 基础兼容面都是真实存在的**，不是空壳。
2. **完成态表述明显超前于业务完整性证据**：foundation/contract regression 很多，但 canonical resource filling 与完整 browser business acceptance 仍未闭环。
3. 主要问题不是“完全没实现”，而是：
   - 文档/状态声称比当前实现更强；
   - fixture、acceptance、目录模型、capability wiring 有若干漂移；
   - 新人上手与完整验证闭环仍依赖隐含知识。

---

## Review method

### 文档对照组

- **R1 主线契约**：审查 V4 主线、CLI/workspace harness、XDG/runtime、权限/bridge 边界
- **R2 Story systems**：审查 StoryGraph / StoryRAG / StorySwarm / ReportAgent / external swarm
- **R3 QA 证据链**：审查 regression gates、browser acceptance、pi acceptance、active gap 证据链

### 盲审组

- **B1 上手体验**：只看 README / package scripts / fixture / 顶层入口
- **B2 实现自洽**：只看 `src/**`、`test/**`、`fixtures/**`、顶层配置
- **B3 验证闭环**：只看 scripts / tests / fixture / build 配置

### 合并规则

- 优先保留 **多 reviewer 共识**。
- 单 reviewer 发现但证据强的项也保留，并标注来源。
- 不把“本次未实际跑命令”误写成“测试不存在”；静态存在性与运行成功证据分开记录。

---

## Confirmed progress worth keeping

以下进展被多个 reviewer 或强证据确认：

- 根目录主线确实已经是 **V4 TypeScript mono app**。
- `novelfabric` 单入口 + 多子命令 CLI 面真实存在，覆盖 `config/workspace/project/files/runtime/.../web` 等大面。
- XDG / `~/.config/novelfabric` 配置根约束已有实现与测试。
- 50000+ 端口约束已实现并有测试。
- shared workspace file service、protected path、atomic write、audit、capability manifest 主线真实存在。
- web-safe NovelFabric tools 已实现，不只是文档声明。
- external swarm REST/MCP 兼容面与相关测试真实存在。
- Playwright UI-only 路径真实存在；QA contract、runtime/acceptance tests、pi hard gate 真实存在。

这些说明主线不是“未开始”，而是处于 **foundation 很强、业务完整性未收口** 的阶段。

---

## Current status view

### Active primary gaps

| Gap ID | Priority | Current status        | Truthful scope now                                                                                                                                                                                     | Evidence basis                                                                                                            |
| ------ | -------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------- |
| G-01   | P1       | **Open main blocker** | 已从“基础未绿”收窄为 **PASS 级 browser closeout + canonical business-resource completeness / archive closeout evidence**。代码侧基线与 kept-workspace pi acceptance 已补齐，但正式 closeout 仍未成立。 | `docs/reviews/turn1_gaps.md` G-01 节；`batchD/g01-final-audit-verify.md`；`batchD/g01-pass-acceptance-evidence-result.md` |

### Downgraded / secondary follow-ups

| Gap ID | Priority now | Current status                   | Truthful scope now                                                                                                                                                                        | Evidence basis                                                                                                                                              |
| ------ | ------------ | -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G-03   | Follow-up    | **Downgraded from main blocker** | Batch C 最小安全修复已满足原主诉求：默认 own+shared、cross-profile gating、denied/redacted counts 已落地。剩余 richer source metadata / finer redaction semantics 仅作为 follow-up note。 | `batchC/g03-review.md`                                                                                                                                      |
| G-04   | Follow-up    | **Main implementation closed**   | `G-04a` auth blocker、`G-04b` context baseline、`G-04c` structured round outputs (M4) 均已完成；当前仅剩 **`ReportAgent evidence gap`** 作为次级 follow-up，不再属于当前主开放项。        | `batchC/g04a-blocker-review.md`；`batchD/g04-post-baseline-audit.md`；`batchD/g04-post-baseline-facts.md`；`batchD/g04c-structured-round-outputs-result.md` |
| G-08   | Secondary    | **Not a current main blocker**   | 仍可保留为 runtime / bridge clarity 的次级边界问题，但本轮没有证据支持其与 G-01 / G-04 并列。                                                                                             | `batchB/post-batchB-triage.md`；原 G-08 merged finding                                                                                                      |

### Closed / materially closed

| Gap ID | Prior severity | Current status                 | Closeout summary                                                                                     | Evidence basis                                             |
| ------ | -------------- | ------------------------------ | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| G-02   | P1             | **Closed / materially closed** | canonical fixture、QA contract 兜底、browser 关键资产检查已补齐；不应再作为当前开放项。              | `batchA/closure-review.md`；`batchB/post-batchB-triage.md` |
| G-05   | P1             | **Closed / materially closed** | canonical layout 已纳入 `imports/normalized` 与 `simulation/active-session.txt`，相关 tests 已覆盖。 | `batchA/closure-review.md`；`batchB/post-batchB-triage.md` |
| G-06   | P1             | **Closed / materially closed** | knowledge capability 已接入底层写路径/权限判断；剩余只是低风险 coverage debt。                       | `batchA/closure-review.md`；`batchB/post-batchB-triage.md` |
| G-07   | P2             | **Closed / materially closed** | `runtime materialize` 已落盘 model-role skeleton，原 gap 已收口。                                    | `batchB/g07-review.md`；`batchB/post-batchB-triage.md`     |
| G-09   | P2             | **Closed / materially closed** | external swarm golden fixtures 与 artifact/documentation 口径已对齐，原冻结面证据 gap 已收口。       | `batchB/g09-review.md`；`batchB/post-batchB-triage.md`     |
| G-10   | P2             | **Closed / materially closed** | `verify:quick` / `verify:full` 与 README/ROADMAP/QA 口径已对齐，不应再保留为开放 gap。               | `batchA/closure-review.md`；`batchB/post-batchB-triage.md` |

### Status refresh note

本页保留后续 merged findings 作为历史审查记录，但 **当前状态视图** 以上述三层为准：

- 当前主开放项仅 `G-01`
- `G-03` / `G-04` / `G-08` 为 follow-up 或已降级的次级项
- `G-02` / `G-05` / `G-06` / `G-07` / `G-09` / `G-10` 不再作为当前开放项

---

## Merged findings

### G-01 Canonical resource filling 仍未闭环

**Severity:** P1  
**Sources:** R1-04, R3-03

**Expected**

- cards / memory / timeline / simulation / writing canonical 资源由 model-backed task 或受控 proposal/apply 路径完整填充；
- 有 citation、provenance、audit、hash、browser/CLI completeness evidence；
- 可以支撑“当前主线已形成业务完整闭环”的说法。

**Actual**

- `docs/qa/v4-full-usability-acceptance.md` 与 `docs/architecture/v4-canonical-resource-materialization-gap.md` 自身仍把该 gap 视为活跃；
- **最新代码侧基线已不再阻塞**：`npx vitest run test/cards/proposals.test.ts` 10/10、`npm test -- test/workflow/index.test.ts` 16/16、`npm run typecheck`、`npx prettier --check src/cards/proposals.ts test/cards/proposals.test.ts test/workflow/index.test.ts src/workflow/index.ts src/memory/service.ts` 已通过；
- `NOVELFABRIC_KEEP_PI_ACCEPTANCE_WORKSPACE=1 npm run test:pi-acceptance` 也已真实通过，并保留了工作区、runtime root、workflow job id、context-pack/output 路径、artifact hashes、trace JSONL 与 audit JSONL；因此 acceptance report 不再应该大面积停留在 `N/A`；
- cards 侧也已不再停留在 scaffold shell / world-only 弱证据，当前仓库现有证据更准确地应表述为“cards + memory + timeline + workflow + kept-workspace pi acceptance 的 partial real-path completeness”；
- 但 closeout 仍未成立，因为这次 hard gate 仍只证明 import/context-pack + semantic output 保存路径，而不是 PASS 级 canonical business completeness；同时 browser closeout 证据也尚未跑到 PASS。

**Why it matters**

这是本轮最核心结论：**项目不是没做出来，而是不能把 foundation 完成误报成业务完成。**

**Suggested fix**

- 不要再把 G-01 当成“修红测/修 timeout”问题；这一阶段已结束；
- 以 active gap 为中心组织下一轮 **closeout evidence / ownership-boundary** 工作；
- 保持正式 acceptance report 使用这次真实 kept-workspace runtime/artifact evidence，不要回退到泛化 `N/A` 叙事；
- 让 Playwright/CLI completeness checks 直接断言 canonical 目录被 substantive content 填满；
- Route A1 已把 `cards.propose` 从 deterministic semantic closeout 产物降格为 scaffold/proposal shell；后续 cards substantive 线已把 canonical cards 推过 earlier scaffold/world-only 弱证据状态；Route A2 也已进一步补上 `memory/*` / `timeline/branches/*` 的 real-path workflow evidence；这次 kept-workspace pi acceptance 又补上了真实 runtime/content-path 证据，因此旧的 allowed-empty blocker 叙事与“cards substantive 仍是主要 blocker”的口径都应停止复用；当前若继续推进，优先级应收窄到补齐 PASS 级 browser closeout 与 canonical business-resource archive proof。

---

### G-02 Browser acceptance fixture / 默认 E2E 覆盖漂移 / QA contract 兜底不足（已收口）

**Current status:** Closed / materially closed  
**Original severity:** P1  
**Sources:** R3-01, R3-02, B3-01

> Historical merged finding preserved below. Current ledger status is **closed**, based on Batch A/B closeout evidence.

**Expected**

- canonical browser acceptance fixture 存在且被当前测试真实引用；
- 默认 `test:e2e` 的范围与文档中的 browser acceptance 说法一致，或文档明确说明“稳定子集门禁 / 重型工作流门禁”的分层。

**Actual**

- 文档与测试都引用根目录 `test_novel.txt`，但仓库中缺失该文件；
- `test:e2e` 默认只跑更轻的 runtime-composer spec；较重的 source workflow 在 `test:e2e:workflow`，且仍未覆盖文档里提到的完整 10 步浏览器验收；
- 现有 acceptance contract test 更偏 archive/字符串存在性回归，未能把 fixture/关键资产缺失拦在门内。

**Suggested fix**

- 恢复或替换 canonical browser fixture，并统一更新文档与 spec 到 `fixtures/acceptance/test_novel.txt`；
- 明确 `test:e2e` vs `test:e2e:workflow` 的定位；
- 若文档继续宣称完整 browser business acceptance，则补齐 GraphRAG / 10 轮 simulation / export 等断言；
- 为 acceptance contract 增加 fixture existence / critical asset presence / report field completeness 检查，避免同类漂移再次漏检。

---

### G-03 Recall 权限边界未达到项目级约束（已降级为 follow-up）

**Current status:** Downgraded follow-up note  
**Original severity:** P1  
**Sources:** R1-01

> Historical merged finding preserved below. Main security blocker was addressed in Batch C; remaining work is richer metadata / finer redaction semantics, not a current primary blocker.

**Expected**

- recall 按 workspace + actor/profile/card 授权；
- 默认只读本角色记忆与显式共享记忆；
- 跨 profile 读取必须显式授权并带 redaction / source metadata。

**Actual**

- 当前 `memory.recall` 更像“有 capability 即可广泛召回”；
- 搜索面覆盖 `memory/global` / `branches` / `chapters` / 指定 agent profile；
- 未见 cross-profile 授权矩阵与 redaction 证据。

**Suggested fix**

- 在 memory recall 服务层引入 profile-aware auth；
- 区分共享/私有记忆域；
- 返回结果附带授权来源与脱敏信息；
- 增补 denied/allowed/redacted 测试。

---

### G-04 Story systems 主题簇：主实现项已完成，剩余收窄为 ReportAgent follow-up

**Current status:** Main implementation closed; secondary follow-up remains  
**Severity now:** Follow-up（剩余项为 `ReportAgent evidence gap`，更接近 P2）  
**Sources:** R2-01, R2-02, R2-03；`batchD/g04-post-baseline-audit.md`；`batchD/g04-post-baseline-facts.md`；`batchD/g04c-structured-round-outputs-result.md`

> Current truthful framing after G-04c: `G-04a` actor→agent auth blocker is fixed, `G-04b` StorySwarm context completeness baseline is complete, and **`G-04c: structured agent round outputs (M4)`** is also complete. `G-04` 不再是当前主开放项；剩余仅保留 `ReportAgent evidence gap` 作为次级 / P2-like follow-up。Historical merged finding preserved below for audit history.

**Expected**

- StorySwarm 不仅有 richer context-pack，还应具备更明确的 **structured agent round outputs**；
- 单轮 agent / system-role 输出应从当前 baseline 提升到 M4 级结构化结果，而不是停留在 summary + 单 action；
- ReportAgent 不只是 generic task shell，而是对 simulation report / consistency / branch-impact / interview / prewrite 等有更明确物化或专用 schema/test。

**Actual after G-04c**

- `G-04b` 已把 StorySwarm context baseline 推过“安全任务壳”阶段：`agentSoulEvidence`、`cardEvidence`、`timelineEvidence` 已落地并通过 service/CLI tests；
- `G-04c` 已把单轮输出提升到 M4 结构化结果：`SimulationTurnProposal` / `SimulationTurn` 现已具备 `intent`、`reasoningSummary`、`actions[]`、`consistencyChecks`，同时保留 legacy `summary` / `action` 兼容字段，并已在 service / CLI 测试与 round artifact 落盘路径中验证；
- 因此 `G-04` 主实现项已完成，不应再把“pre-M4 round output schema”或“broader StorySwarm context completeness”复述成当前主 blocker；
- ReportAgent 机制存在，但多种报告语义的专用兑现证据仍不足，现应单列为次级 / P2 follow-up。

**Suggested follow-up**

- 将 `G-04` 从当前主开放项中移除；
- 保持 `ReportAgent evidence gap` 为独立次级后续项，而不是回滚到泛化 story-systems blocker 叙事；
- 后续若继续推进，范围应聚焦 report-kind specific schema / materialization / acceptance evidence，而不是重开已完成的 G-04a/G-04b/G-04c。

---

### G-05 Workspace canonical layout / fixture / tests 漂移（已收口）

**Current status:** Closed / materially closed  
**Original severity:** P1  
**Sources:** B2-01, B2-02

> Historical merged finding preserved below. Current ledger status is **closed** based on Batch A/B closeout evidence.

**Expected**

- canonical layout、fixture、doctor tests、knowledge source directories 使用同一套目录模型。

**Actual**

- `simulation/active-session.txt` 被 layout 视为 required，但 `valid-basic` fixture 没有；
- `imports/normalized` 被 knowledge 侧视为 source directory，但未进入 canonical layout / fixture。

**Suggested fix**

- canonical layout 显式纳入 `imports/normalized`；
- fixture 补齐 `simulation/active-session.txt` 与 `imports/normalized/`；
- doctor / project / knowledge / CLI tests 显式覆盖这两项，避免“实现定义一套、样例另一套”。

---

### G-06 Knowledge capability 命令面与底层写路径未完全贯通（已收口）

**Current status:** Closed / materially closed  
**Original severity:** P1  
**Sources:** B2-03

> Historical merged finding preserved below. Current ledger status is **closed**; any remaining test-depth debt is secondary, not a primary blocker.

**Expected**

- `knowledge.rebuild` / `knowledge.query` 之类 domain capability 不只是命令名，而是真正参与底层授权判断。

**Actual**

- 表面有 actor/capability 语义；
- 但 reviewer 指出 knowledge 写路径更依赖通用 `files.write` / `project.manage`。

**Suggested fix**

- 在 `rebuildKnowledgeIndex` 与 `buildContextPack` 写入路径显式传入 domain capability；
- 增加 service 与 CLI 两层 capability denied/allowed 测试。

---

### G-07 Runtime materialize 与模型角色契约未完全对齐（已收口）

**Current status:** Closed / materially closed  
**Original severity:** P2  
**Sources:** R1-02

> Historical merged finding preserved below. Current ledger status is **closed** based on Batch B review and triage.

**Expected**

- `runtime materialize` 后应至少得到 NovelFabric-owned runtime config 骨架；
- workflow 与 acceptance model role 分层要么已落地，要么初始化路径明确。

**Actual**

- 当前模型角色通常需要手动补；
- hard-fail contract 很严格，但默认初始化链不完整。

**Suggested fix**

- 为 materialize 增加 role skeleton；或新增首启配置命令；
- 文档区分“已物化 runtime root”与“仍需初始化模型角色”。

---

### G-08 metadata-only extensions 与真实 bridge/tool 注入边界不清（次级 follow-up）

**Current status:** Secondary follow-up  
**Original severity:** P2  
**Sources:** R1-03

> Historical merged finding preserved below. No new evidence in this refresh promotes it back to a primary blocker.

**Expected**

- 用户/开发者能清楚知道：runtime root 里哪些是策略元数据，哪些是真正可执行的 extension/tool 入口。

**Actual**

- XDG runtime root 物化的是 metadata-only 扩展记录；
- 真实 web-safe tools 更多在 TS 宿主层。

**Suggested fix**

- 要么真正物化可执行扩展；
- 要么把文档改成“metadata + host injection”模型，避免误解成已安装完整 pi SDK extension 包。

---

### G-09 external swarm 兼容性证据仍不够“冻结面级别”（已收口）

**Current status:** Closed / materially closed  
**Original severity:** P2  
**Sources:** R2-04, R2-05

> Historical merged finding preserved below. Current ledger status is **closed** based on Batch B review and triage.

**Expected**

- frozen compatibility surface 有共享 golden fixtures；
- 文档承诺的最小 artifact 集（尤其 memory/log）与实现一致。

**Actual**

- HTTP/MCP 测试不少，但缺统一 golden fixture；
- 文档中的部分 artifact 承诺尚未完全落盘。

**Suggested fix**

- 增加 fixture 化的 request/response goldens；
- 要么补 memory/log 落盘，要么下调文档描述为当前最小集。

---

### G-10 上手与完整验证闭环仍依赖隐含知识（已收口）

**Current status:** Closed / materially closed  
**Original severity:** P2  
**Sources:** B1-01..05, B3-03, B3-04

> Historical merged finding preserved below. Current ledger status is **closed** based on Batch A/B closeout evidence.

**Expected**

- README / ROADMAP 当前口径一致；
- 有清楚的 prerequisites；
- 有 `quick verify` / `full verify` / `needs credentials` 分层；
- 新人能快速知道第一条真实使用路径。

**Actual**

- README 与 ROADMAP 主线口径漂移；
- 无统一 full verify 入口；
- Playwright / pi acceptance / CLI 帮助等依赖关系对新人不够自解释；
- 本地未安装依赖时 CLI help 直接落到 `tsx: command not found` 级错误。

**Suggested fix**

- 更新或归档 ROADMAP；
- README 增补 prerequisites、first-10-minutes、test matrix；
- 新增 `verify:full` 聚合脚本或等价入口。

---

## Consensus vs. single-source findings

### 多 reviewer 共识

- **完成表述超前于真实业务完整性**：R1 + R3
- **browser acceptance / fixture / default E2E 有漂移**：R3 + B3
- **上手与验证入口不够自解释**：B1 + B3

### 单 reviewer 但证据强

- **recall 权限/redaction 边界**：R1
- **Story systems 语义能力与文档不一致**：R2
- **workspace canonical layout / knowledge 目录模型漂移**：B2
- **knowledge capability wiring 未贯通**：B2

---

## Recommended repair queue

### Priority 1

1. **先收口 active gap：canonical resource filling**
   - 这是所有“是否真完成”的核心分水岭。
2. **修 browser acceptance fixture / coverage 漂移**
   - 否则 QA 证据链会继续失真。
3. **补 recall 授权与 redaction**
   - 这是项目级安全/权限硬约束。
4. **统一文档与实现的 Story systems 能力表述**
   - 先停止过度声称，再决定补实现还是降状态。

### Priority 2

5. **统一 canonical layout / fixture / tests / source directories**
6. **打通 knowledge capability 到底层 write path**
7. **补 runtime init / model role skeleton**
8. **明确 metadata-only extensions 的真实运行模型**
9. **补 external swarm golden fixtures 与 artifact 契约**
10. **整理 onboarding / verify matrix / prerequisites**

---

## Suggested verification for next round

下一轮修复后，至少应重新收集以下证据：

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run test:runtime
npm run test:contracts
npm run test:acceptance
npm run build
npm run web:build
npm run format:check
npm run test:e2e
npm run test:e2e:workflow
```

另需补：

- 一份真实 `docs/qa/templates/acceptance-report.md` 填写后的 full acceptance 报告
- browser trace / screenshots
- canonical resources 的 paths + hashes + provenance
- pi acceptance / model role / runtime config 的成功执行证据

---

## Appendix: source files

- `review_runs/r1-mainline-contract.md`
- `review_runs/r2-story-systems.md`
- `review_runs/r3-qa-evidence.md`
- `review_runs/b1-first-contact.md`
- `review_runs/b2-implementation-coherence.md`
- `review_runs/b3-validation-loop.md`
