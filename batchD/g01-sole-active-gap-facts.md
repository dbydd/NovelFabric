# G-01 sole active gap facts

以下为基于**当前总账**（`docs/reviews/turn1_gaps.md`）与**G-01 closeout 相关文档**整理的最新可引用事实，仅做事实摘录，不延伸实现建议。

1. **“当前主开放项仅 `G-01`。”**  
   依据：`docs/reviews/turn1_gaps.md` 的 `Current status view` 明确写明：`G-01 | P1 | Open main blocker`，并在 `Status refresh note` 中写出“当前主开放项仅 `G-01`”；同页还把 `G-03 / G-04 / G-08` 降为 follow-up/secondary，把 `G-02 / G-05 / G-06 / G-07 / G-09 / G-10` 标为 closed/materially closed。

2. **G-01 的真实范围已经收窄，不再是“基础未绿”问题，而是 closeout 证据问题。**  
   依据：`docs/reviews/turn1_gaps.md` 直接表述：G-01 已从“基础未绿”收窄为“**PASS 级 browser closeout + canonical business-resource completeness / archive closeout evidence**”；`batchC/g01-closeout-handoff.md` 也明确说“G-01 现在不应再被拆回‘先修权限/先修 context-pack’大包；应直接进入 canonical resource filling closeout”。

3. **G-01 之所以能被收窄，是因为前置 gap 已经被视为既有基础，而不是当前主阻塞。**  
   依据：`batchC/g01-closeout-handoff.md` 将 `G-02 / G-05 / G-06 / G-07 / G-09 / G-10`、以及 `G-03` 最小安全修复、`G-04a` context-pack 授权修复都列为“已确认前置条件”，并给出结论：G-01 现在应直接进入 closeout，而不是回头重做这些项。

4. **代码侧最新基线已经是绿色，G-01 不应再被表述为“继续修红测”。**  
   依据：`batchD/g01-final-audit-verify.md` 记录了最新成功复验：`npm run typecheck` PASS、`npm test -- test/workflow/index.test.ts` PASS（`16/16`）、`npx prettier --check src/workflow/index.ts test/workflow/index.test.ts` PASS；同文档结论写明：**“G-01 当前已离开‘红测/门禁未过’的阶段。”**

5. **workflow verify 的 closeout 语义检查已经挂上主验证路径，且覆盖 canonical roots。**  
   依据：`batchD/g01-closeout-semantics-audit.md` 明确指出：`verifyWorkflow()` 会收集 `closeoutCoverage`，受检 root 包含 `cards/characters`、`cards/rules`、`cards/scenes`、`cards/world`、`memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches`、`simulation/turns`、`simulation/logs`、`writing/chapters`；`batchD/g01-closeout-semantics-facts.md` 也把“workflow closeout coverage 机制确实存在”列为可直接成立的事实。

6. **当前正向 green 主路径里，被明确证明为 substantive / non-template / has provenance 的 canonical 资源仍是有限集合。**  
   依据：`batchD/g01-closeout-semantics-audit.md` 只把以下几类列为当前正向主路径已证明的资源：`cards/world`、`simulation/turns`、`simulation/logs`、`writing/chapters`；同文还指出 `cards/*` 的主路径证明目前只能准确落到 `cards/world`，不能泛化为“所有 card roots 都已被真实主路径证明”。

7. **`memory/*` 与 `timeline/branches/*` 在当前正向 closeout 测试里仍被允许为空，因此它们还不能被当成 PASS 级完整性证据。**  
   依据：`batchD/g01-closeout-semantics-audit.md` 与 `batchD/g01-closeout-semantics-facts.md` 都明确写到：正向测试把 `memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches` 的期望写成 `artifactPath: null`，其缺失在 `verifyWorkflow()` 中只会形成 warning，不会让 `valid` 变成 false。

8. **仓库已经有真实的 kept-workspace pi acceptance 证据，且这条硬门禁是通过的。**  
   依据：`docs/qa/v4-full-usability-acceptance.md` 的 `Latest status (2026-06-16)` 写明：`NOVELFABRIC_KEEP_PI_ACCEPTANCE_WORKSPACE=1 npm run test:pi-acceptance` 已成功完成；`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md` 列出了 runtime root、workflow job id `pi-acceptance`、context-pack artifacts、`reports/pi-acceptance-output.json`、trace hash、audit JSONL hash 等真实证据；`batchD/g01-pass-acceptance-evidence-result.md` 也把该命令结果标为 PASS。

9. **但这条 pi acceptance 证据仍只证明到“import/context-pack + saved semantic output”，还不是 archive-ready workflow closeout。**  
   依据：`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md` 明确写出 `Closeout state: PARTIAL`，并写明 kept workspace 的 workflow state 在抓取时只有 `import.normalize` 与 `import.context-pack` 完成；同报告的 `Remaining gaps` 第 1、2 条明确说：该 hard gate 还**不能证明** PASS 级 canonical `cards / memory / timeline / simulation / report / writing` completeness，也**不是** archive-ready workflow closeout evidence。

10. **PASS 级 browser closeout 证据仍缺失；当前只有一次真实但未通过的 Playwright 证据尝试。**  
    依据：`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md` 写明：`npm run test:e2e:workflow` 在 900s worker timeout 内未完成，因此“no PASS-grade browser closeout obtained in this pass”；`docs/qa/v4-full-usability-acceptance.md` 也直接写明 browser-backed closeout evidence 仍 incomplete；`batchD/g01-browser-closeout-facts.md` 则把现有浏览器事实进一步收窄为：trace/network 已存在，导入与工作流启动已到达，但卡在真实 workflow step 推进/完成判定上。

11. **当前尚缺的 PASS/archive 级证据，本质上只剩两类：浏览器 PASS closeout，与 canonical business-resource 的 archive proof。**  
    依据：`docs/reviews/turn1_gaps.md`、`docs/qa/v4-full-usability-acceptance.md`、`docs/architecture/v4-canonical-resource-materialization-gap.md` 的最新口径一致：仓库现在已有“broader partial real-path completeness picture”，但仍缺“**final PASS-grade closeout proving full canonical business completeness**”以及“**browser-backed archive closeout evidence**”；`batchD/g01-pass-acceptance-evidence-result.md` 也把推荐下一步精确收束为这两个 blocker。

12. **关于 G-01 blocker 的旧叙事需要谨慎引用：高层状态“仍未 closeout”成立，但部分旧原因已过时。**  
    依据：`batchD/g01-closeout-semantics-facts.md` 与 `batchD/g01-closeout-semantics-audit.md` 都指出：旧说法里“`writing.apply` 仍 deterministic 生成 `memory/*` / `timeline/branches/*`”已被当前代码直接否定；因此，**“G-01 仍 open / PARTIAL”这个结论成立，但不应继续照搬过时的 blocker 叙事。**

## 一句话总括

**最新可对外复述的口径是：G-01 目前是仓库唯一主开放项；代码侧与 kept-workspace pi acceptance 侧都已有真实绿色证据，但正式 closeout 仍卡在两件事上——PASS 级 browser evidence，以及 PASS/archive 级 canonical business-resource completeness proof。**
