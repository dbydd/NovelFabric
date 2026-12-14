## Review
- Correct:
  - 当前 `workflow verify` 的 closeout 语义检查已经挂到主验证路径：`verifyWorkflow()` 会收集 canonical resource coverage，并在 workflow `completed` 时生成 closeout issue；受检 root 明确包含 `cards/characters`、`cards/rules`、`cards/scenes`、`cards/world`、`memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches`、`simulation/turns`、`simulation/logs`、`writing/chapters`。证据：`src/workflow/index.ts:883-929`。
  - 以“当前真实 green 主路径”看，被 workflow 正向路径明确覆盖、且在测试里被证明为 substantive/non-template/has provenance 的 canonical resources 只有这几类：
    - `cards/world`：正向测试实际执行 `cards.propose -> cards.apply`，且只断言产出 `card-world` artifact。证据：`test/workflow/index.test.ts:988-1012`。
    - `simulation/turns`：正向测试实际执行 `swarm.task.create`，并断言产出 5 个 `simulation-turn-*` artifacts；closeout coverage 再断言该 root 为 substantive/non-template/has provenance。证据：`test/workflow/index.test.ts:1055-1066,1215-1220`。
    - `simulation/logs`：closeout coverage 在正向测试中断言该 root 为 substantive/non-template/has provenance。证据：`test/workflow/index.test.ts:1221-1226`。
    - `writing/chapters`：`writing.apply` 当前只把已验证 draft 应用到 `writing/chapters/<jobId>.md`，并由 `renderAppliedChapterMarkdown()` 写入 `Source Anchors` / `Citations` / `Provenance`。证据：`src/workflow/index.ts:1768-1781`，`src/writing/index.ts:274-303,429-440`，以及正向测试 `test/workflow/index.test.ts:1142-1157,1227-1232`。
  - `writing.apply` 已不再负责 deterministic 生成 `memory/*` / `timeline/branches/*`。当前代码路径只调用 `applyWritingDraft()`，没有额外 closeout 物化步骤。证据：`src/workflow/index.ts:1768-1781`；仓内对 `materializeWorkflowCloseoutArtifacts` 的字面检索无命中。
  - 当前 repo-local green 路径中，被明确允许为空的 canonical resources 是：`memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches`。正向测试把这些 root 的期望直接写成 `artifactPath: null` 且其余字段均为 false；`verifyWorkflow()` 对这类缺失只记 `warning`，不会让 `valid` 变成 false。证据：`test/workflow/index.test.ts:1175-1214`；`src/workflow/index.ts:989-995`。
- Blocker:
  - 相对 `docs/architecture/v4-canonical-resource-materialization-gap.md` 的现行标准，当前真正还没过 semantic/ownership boundary 的代码面 blocker 已经不是 `writing.apply`，而是 `cards.propose`：它仍在 core TypeScript 内 deterministic 地制造语义卡片，而不是走 model-backed 或 user proposal/apply 的语义产出路径。证据：
    - `proposeCards()` 只创建一张 proposal card：`const proposalCards = [singleProposedCard(...)]`，见 `src/cards/proposals.ts:196-203`；
    - `singleProposedCard()` 默认通过 `cardKindFromContextPack()` / `titleFromContextPack()` 决定卡类型与标题，并回退到 `deterministicCardContent()` 生成内容，见 `src/cards/proposals.ts:293-306`；
    - `deterministicCardContent()` 只是把 citation/excerpt 拼成固定模板 Markdown，见 `src/cards/proposals.ts:447-472`；
    - `cardKindFromContextPack()` / `titleFromContextPack()` 仍是启发式推断，见 `src/cards/proposals.ts:485-499`。
  - 因此，当前真实主路径下 `cards/*` 的 canonical coverage 只能被证明到 `cards/world`，而不是 gap 文档要求的完整 semantic card filling。`cards/characters`、`cards/rules`、`cards/scenes` 在当前 green 主路径中没有被正向测试证明为自然产出；结合 `proposalCards` 仅 1 张与正向测试只断言 `card-world`，当前最准确口径就是“world card 被 workflow 覆盖，其余 card roots 未被真实主路径证明”。证据：`src/cards/proposals.ts:196-203`，`test/workflow/index.test.ts:1005-1010`。
  - 相对 gap 文档的 full standard，`memory/*` 与 `timeline/branches/*` 虽然不再是 deterministic ownership 违规点，但它们目前仍没有 real-path 的 model/proposal-backed 填充证据；当前 green 路径只是“允许为空并保持 verify 通过”，还不能据此宣称 canonical semantic filling 已完成。证据：`test/workflow/index.test.ts:1175-1214`，`src/workflow/index.ts:989-995`。
- Note:
  - 旧 blocker 中以下两条已过时，不应继续沿用 Route A 叙事：
    1. “`writing.apply` 仍调用 `materializeWorkflowCloseoutArtifacts()` deterministic 生成 `memory/*` / `timeline/branches/*`”——与当前代码不符。当前 `writing.apply` 只产出 `writing/chapters`。证据：`src/workflow/index.ts:1768-1781`；而旧说法仍写在 `docs/architecture/v4-canonical-resource-materialization-gap.md:128-135`、`docs/qa/v4-full-usability-acceptance.md:75-79`、`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md:61-64`。
    2. “focused workflow 正向 closeout test 仍手工补 `cards/*` 并 patch artifacts manifest”——对当前成功主路径已不成立。当前正向测试实际走 `cards.propose -> cards.apply -> ... -> writing.review -> verifyWorkflow`，没有在该成功用例里手工写 `cards/*` 或回写 artifacts manifest。证据：`test/workflow/index.test.ts:988-1235`。仍存在人工造景的是后面的负向 fixture 测试（用于验证 missing/unreadable closeout issues），不是正向 green 主路径。证据：`test/workflow/index.test.ts:1237-1273`。
  - 因而，若只按“当前代码/测试事实”回答：G-01 现在的剩余 closeout blocker 已收缩为两层：
    - 代码层真实 semantic/ownership blocker：`cards.propose` 仍是 deterministic core synthesis；
    - closeout 证据层 blocker：`memory/*` / `timeline/branches/*` 目前只是被允许为空，尚无新的 real-path model/proposal-backed canonical filling 证据。
  - 额外事实：用户要求读取 `plan.md`，但仓库当前不存在该文件（`ENOENT`）；`progress.md` 当前仅记录 G-09，与本次 G-01 closeout semantics audit 无直接状态增量。