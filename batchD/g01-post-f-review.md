# G-01 post-F 只读审查结论

## overall verdict
G-01 **还不能按 closeout 完成判定**，但当前线程的状态已经从“先修红测/先修局部稳定性”明显前移到“**收口判据与证据链对齐**”阶段。

更准确地说：
- 若只看**本轮代码稳定性基线**，结合用户给定最新事实（`npm test -- test/workflow/index.test.ts` 16/16 通过、targeted prettier 通过、此前 `npm run typecheck` 通过），当前工作树已不再处于“测试直接阻塞、必须继续主动修 bug”状态。
- 若看 **G-01 的正式 closeout 标准**，它仍 **未完成**，因为剩余问题不只在文档，还包括已验证的 **ownership boundary / 测试造景** 级别代码问题，不能简单归类为“只等文档收尾”。

结论：**线程优先级已从主动救火转向收口，但还没有转成纯 docs/evidence 等待态。**

## code-side status
### 结论
- **代码/测试作为“当前 cut 可继续推进”的状态：基本可接受。**
- **代码/测试作为“G-01 closeout 已满足”的状态：不可接受。**

### 证据
- `verifyWorkflow()` 已把 closeout coverage 纳入主验证结果，并在 completed workflow 时追加 closeout issue，说明 closeout 骨架已接上线：`src/workflow/index.ts:883-894`。
- closeout 目标目录已覆盖 canonical 资源面：`cards/*`、`memory/*`、`timeline/branches`、`simulation/*`、`writing/chapters`，见 `src/workflow/index.ts:917-929`。
- `writing.apply` 现在确实会在真实 workflow 路径中落盘 `memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches`，不再只是 verify 常量声明：`src/workflow/index.ts:1768-1786`, `src/workflow/index.ts:2362-2455`。
- `workflow_artifact_unreadable` 与 closeout unreadable/missing issue 逻辑都在实现里：`src/workflow/index.ts:847-853`, `src/workflow/index.ts:984-1035`。
- CLI workflow 基线 smoke 仍然是绿的：`test/cli/workflow.test.ts:127-140`；我实际运行 `npx vitest run test/cli/workflow.test.ts`，1/1 通过。
- contract gate 仍然是绿的：我实际运行 `npm run test:contracts`，17/17 通过。
- `npm run typecheck` 我实际复跑通过；`npx prettier --check test/workflow/index.test.ts` 也通过。
- 第七刀 F 的结果文件明确记录了当前 `test/workflow/index.test.ts` 在提高 timeout 后曾 16/16 通过：`batchD/g01-seventh-cut-f-result.md:37-61`。

### 仍然存在的代码侧 blocker
1. **closeout 资源的语义 ownership 仍不符合 active gap 约束。**
   - `materializeWorkflowCloseoutArtifacts()` 直接由 TypeScript 合成 `memory/*` 与 `timeline/branches/*` 内容：`src/workflow/index.ts:2397-2455`。
   - 但 gap 文档明确要求这些 semantic resources 必须来自受限 model/agent task 或 user proposal/apply，CLI 不应 deterministic manufacture content：`docs/architecture/v4-canonical-resource-materialization-gap.md:15-24`, `:44`, `:66-76`, `:97-105`。
2. **cards 面仍未达到 closeout 语义要求。**
   - `proposeCards()` 仍走 `singleProposedCard()`，默认内容来自 `deterministicCardContent()`：`src/cards/proposals.ts:196`, `:293-305`, `:447-467`。
   - `cardKindFromContextPack()` / `titleFromContextPack()` 仍在用启发式推断：`src/cards/proposals.ts:485-495`。
3. **主 workflow 长测仍依赖测试手工补 card 文件并手工回写 artifacts manifest，不能证明 workflow 自身完成了完整 canonical coverage。**
   - `test/workflow/index.test.ts:1076-1148` 直接 `writeWorkspaceFile(...)` 写 `cards/characters|rules|scenes|world/${jobId}.md`，再重写 `.novelfabric/jobs/${jobId}/artifacts.json`。
4. **CLI / Web closeout 可见性还没升级到 completeness 视角。**
   - CLI 测试只断言 `valid === true`，未断言 `closeoutCoverage`：`test/cli/workflow.test.ts:127-140`。
   - bridge 仅返回 `valid` 与 `issues`：`src/web/bridge-plugin.ts:1114-1131`。
   - Web 面板也只展示“验证通过/未通过”和 issue 列表：`src/web/App.vue:3543-3553`。
   - e2e 仍只验证 `swarm-output` / `report-artifact` / `writing-draft` 可见，并打开 `writing-draft`，没有检查 canonical chapter/card/memory/timeline：`test/e2e/source-workflow.spec.ts:94-115`。

## non-code blockers
以下 blocker 明确属于**非代码收口面**，且当前仍未关闭：

1. **QA 文档仍把 G-01 明确标为 fresh active gap。**
   - `docs/qa/v4-full-usability-acceptance.md:53-73` 仍写明 `Fresh Active Gap: Agent-Generated Workspace Resource Filling`，并要求 gap 保持开启，直到 real-path run 产出 canonical resources + model-run evidence。
2. **架构 gap 文档仍未归档/close。**
   - `docs/architecture/v4-canonical-resource-materialization-gap.md:1-15`, `:97-122` 仍明确说明该 gap 处于 active 状态，并把 deterministic semantic projection 视为错误方向。
3. **contract test 仍以“partial coverage archive 仍存在”为当前真相。**
   - `test/acceptance/v4-full-usability.contract.test.ts:109-120` 仍固定检查 `v4-real-path-partial-coverage-2026-06-08.md`，并要求其中包含 `Canonical NovelFabric business workspace coverage: incomplete`。
4. **缺少 G-01 closeout acceptance report。**
   - 我检索 `docs/qa/**/*g01*` 未发现任何 closeout report 文件。
   - QA 文档要求完整 acceptance report 至少包含 commit、workflow job id、pi session、context-pack hashes、proposal/artifact paths、validation outputs、audit JSONL、final chapter/report、Playwright trace：`docs/qa/v4-full-usability-acceptance.md:182-198`。
5. **`verify:full` 仍未包含 `test:pi-acceptance`，因此“全量验证绿”不等于 G-01 证据闭环。**
   - `package.json:27-28` 可见 `verify:full` 不跑 `test:pi-acceptance`；QA 文档则把它定义为 hard pi-backed content gate：`docs/qa/v4-full-usability-acceptance.md:223-233`。

## residual risks
1. **线程状态判断风险**：如果把“16/16 通过”误解为“G-01 已 closeout”，会跳过仍然存在的 ownership boundary 与 acceptance evidence 问题。
2. **测试脆弱性风险**：第七刀 F 只提高了 real-LLM 长测 timeout，没有改变实现或稳定化机制：`batchD/g01-seventh-cut-f-result.md:3-5`, `:10-35`, `:63-72`。因此它解决的是时长门限，不是语义闭环。
3. **验收可见性风险**：即便 `workflow verify` 绿了，当前 CLI/Web/Playwright 仍没有把 closeout completeness 当成一等验收对象，容易出现“状态绿但业务 completeness 仍未关账”。
4. **证据归档风险**：没有 acceptance report / trace / closeout archive，reviewer/verifier 仍无法对 G-01 做正式关账复盘。
5. **fresh rerun 风险**：我本地复跑 `npm test -- test/workflow/index.test.ts` 在 1200s timeout 内未拿到完成结果，因此本报告对“16/16 通过”的认定依赖用户给定最新事实与仓内结果记录 `batchD/g01-seventh-cut-f-result.md:37-61`，而不是我这次重新完整复现。

## Review
- Correct: closeout coverage 已真正接入 `verifyWorkflow()`，并覆盖 canonical 资源根目录集合，见 `src/workflow/index.ts:883-894`, `:917-929`。
- Correct: `writing.apply` 已把 `memory/*` 与 `timeline/branches/*` 接入真实 workflow 落盘，不再是纯声明式缺口，见 `src/workflow/index.ts:1768-1786`, `:2362-2455`。
- Correct: 当前最新已知测试事实表明“红测修复”阶段基本结束：`batchD/g01-seventh-cut-f-result.md:37-61` 记录 `test/workflow/index.test.ts` 16/16 通过；我本地复跑 `npm run typecheck`、`npm run test:contracts`、`npx vitest run test/cli/workflow.test.ts`、`npx prettier --check test/workflow/index.test.ts` 也均通过。
- Blocker: closeout semantic resources 仍由 TypeScript deterministic 合成，违反 active gap 的 ownership boundary，见 `src/workflow/index.ts:2397-2455` 对比 `docs/architecture/v4-canonical-resource-materialization-gap.md:15-24`, `:44`, `:66-76`, `:97-105`。
- Blocker: cards 仍依赖 deterministic proposal/content，而不是 model-backed 或 proposal/apply closeout 路径，见 `src/cards/proposals.ts:196`, `:293-305`, `:447-467`, `:485-495`。
- Blocker: workflow 主长测仍手工补 cards 并手工回写 artifact manifest，不能作为 workflow 自产出完整 canonical coverage 的最终证据，见 `test/workflow/index.test.ts:1076-1148`。
- Blocker: QA/contract/acceptance-report 仍全部停留在 active-gap / partial-coverage 叙事，见 `docs/qa/v4-full-usability-acceptance.md:53-73`, `:182-198`; `test/acceptance/v4-full-usability.contract.test.ts:109-120`。
- Note: 当前 thread goal 视角下，G-01 **已经从“主动修红测”转到“收口对齐”阶段**，但**还没转成纯文档/evidence 等待态**；因为剩余 blocker 里仍有实质代码面（ownership boundary、cards deterministic、测试造景）。
- Note: `plan.md` 在当前工作树不存在；本次审查依据实际存在的 `progress.md`、`batchC/g01-closeout-handoff.md`、现行代码/测试/文档完成。