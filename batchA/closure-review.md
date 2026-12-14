# Batch A Closure Review

## Overall verdict

**结论：可以将 Batch A 视为“范围完成，但保留全局格式债”后进入 Batch B。**

本轮要求聚焦的 4 个 gap 已经**实质收口**：

- **G-02（acceptance fixture / QA contract）**：已收口。canonical fixture 已统一到 `fixtures/acceptance/test_novel.txt`，并且 contract test 现在会直接检查 fixture、browser 关键资产与 acceptance report template 字段是否存在（`test/acceptance/v4-full-usability.contract.test.ts:10-12,41-53,113-133`；`test/e2e/source-workflow.spec.ts:33-47`；`docs/qa/v4-full-usability-acceptance.md:166-177,220-241`）。
- **G-05（workspace canonical layout / fixture / tests 漂移）**：已收口。`imports/normalized` 和 `simulation/active-session.txt` 已进入 canonical layout（`src/workspace/layout.ts:14-16,44-46`），且 doctor / project / CLI tests 都补了显式覆盖（`test/workspace/doctor.test.ts:35-44`；`test/workspace/project.test.ts:40-51`；`test/cli/project-workspace.test.ts:73-83`）。
- **G-06（knowledge capability wiring）**：已收口。`rebuildKnowledgeIndex()` 和 `buildContextPack()` 现在都在 service 层显式要求 domain capability，并把 capability 传给底层写路径（`src/knowledge/index.ts:333-410,557-618`）。service deny/allow 测试已补齐（`test/knowledge/index.test.ts:133-223`），CLI 至少补了 `context-pack build` 的 deny 覆盖（`test/cli/knowledge-recall-context-pack.test.ts:162-185`）。
- **G-10（onboarding / verify 入口）**：已收口。`verify:quick` / `verify:full` 已加入脚本（`package.json:21-28`），README/ROADMAP/QA notes 的分层口径已经对齐（`README.md:24-90`；`ROADMAP.md:3-14`；`docs/qa/README.md:24-28`）。

另外，我实测确认：

- `npm run typecheck` 通过。
- targeted tests 通过：`vitest` 跑了 6 个文件、39 个测试，全部通过。
- `npm run format:check` 仍失败，但**失败源不在本轮已改 tracked 文件里**；我单独对本轮已改 tracked 文件跑 `prettier --check`，结果是 **All matched files use Prettier code style!**。

## Blockers

- **未发现会阻止进入 Batch B 的本轮遗漏 blocker。**

## Non-blockers

- **`format:check` 失败不全是“未改历史文件”，但也不是本轮已改 tracked 文件造成的。**
  - `npm run format:check` 报告的 18 个文件里，绝大多数是未触碰的历史 tracked 文件，例如：`src/import/source.ts`、`src/simulation/index.ts`、`src/workflow/index.ts`、`test/cards/proposals.test.ts`、`test/workflow/index.test.ts`、多份 `docs/architecture/*.md`、`AGENTS.md`、`PRODUCT_SPEC.md`、`PRODUCT_SPEC_2.md`。
  - **但并非 100% 都是“历史未改文件”**：其中 `docs/reviews/turn1_gaps.md` 是当前工作树里的新增未跟踪 review 文档，不属于“历史 tracked 文件”。
  - 因此，若要对外表述，建议写成：**“`format:check` 失败来自仓库既有全局格式债，以及一个未纳入本轮交付面的 review 草稿文件；不来自本轮已改 tracked 文件。”**
- **G-06 仍有一个低风险覆盖空洞**：CLI 层没有看到 `knowledge rebuild` 的 deny 集成测试；当前只有 service 层 deny 测试（`test/knowledge/index.test.ts:133-155`）和 CLI 层 `context-pack build` deny 测试（`test/cli/knowledge-recall-context-pack.test.ts:162-185`）。由于 capability 检查在共享 service 层执行，这更像 coverage debt，不是功能 blocker。
- **历史 smoke 文档仍保留旧路径叙述**：`docs/qa/browser-ui-persistence-smoke-2026-06-05.md:7` 仍写的是当时的 repository-root `test_novel.txt`。这份文档本身已明确是历史 smoke 证据（`docs/qa/browser-ui-persistence-smoke-2026-06-05.md:1-3`），不构成当前 contract 漂移，但可能给快速扫文档的人带来一次性困惑。

## Residual risks

- **项目级 gate 口径仍然分层较多。** README/ROADMAP/QA notes 现在把 `verify:full` 定义为“不含 credentials-required pi gate”的本地/浏览器全量入口（`README.md:48-58,80-90`；`ROADMAP.md:7-13`；`docs/qa/README.md:24-28`），但 `STATE.md` 仍把 `npm run test:pi-acceptance` 列在根目录 V4 changes 的 required regression gates 中（`STATE.md:28-40`）。这不影响 Batch A 收口，但后续若有人把 `verify:full` 误读为“所有 release gate”，仍可能产生沟通噪音。
- **当前 acceptance 文档仍明确保留一个更大的活跃产品缺口**：`Agent-Generated Workspace Resource Filling` 仍未关闭（`docs/qa/v4-full-usability-acceptance.md:52-72`）。这表示 Batch A 完成的是“本轮 gap 修补”，不是“产品业务完整性完成”。进入 Batch B 没问题，但不能把 Batch A 的结论外推成 V4 全面完成。
- **全局格式债依旧真实存在。** 如果后续 Batch B 继续要求 `format:check` 作为硬绿门，而不缩小检查范围或先清债，那么仍会被历史文件挡住。

## 是否建议进入 Batch B

**建议进入 Batch B。**

理由：

1. 本轮指定的 **G-02 / G-05 / G-06 / G-10** 已有代码、文档、fixture、测试证据支撑，且未发现阻断性遗漏。
2. `typecheck` 与本轮相关 targeted tests 已通过，我没有发现与 Batch A 目标直接冲突的残余失败。
3. `format:check` 的失败**不来自本轮已改 tracked 文件**；它更接近仓库级历史格式债 + 一个未交付的 review 草稿文件问题，适合作为 Batch B 外围债务管理，而不是拦截本轮收口。

## Evidence run

执行并观察到的命令：

```bash
git status --short
git diff --stat
npm run format:check
npm run typecheck && npm run test -- test/acceptance/v4-full-usability.contract.test.ts test/workspace/doctor.test.ts test/workspace/project.test.ts test/cli/project-workspace.test.ts test/knowledge/index.test.ts test/cli/knowledge-recall-context-pack.test.ts
npx prettier --check CODEX_INFO.md PROJECT.md README.md ROADMAP.md docs/qa/README.md docs/qa/v4-full-usability-acceptance.md package.json scripts/browser-workflow-check.mjs src/knowledge/index.ts src/workspace/layout.ts test/acceptance/v4-full-usability.contract.test.ts test/cli/knowledge-recall-context-pack.test.ts test/cli/project-workspace.test.ts test/e2e/source-workflow.spec.ts test/knowledge/index.test.ts test/workspace/doctor.test.ts test/workspace/project.test.ts package-lock.json
```

关键结果：

- `npm run typecheck`：通过。
- targeted `vitest`：**6 files / 39 tests passed**。
- `npx prettier --check <本轮已改 tracked 文件>`：**All matched files use Prettier code style!**
- `npm run format:check`：失败，列出 18 个文件；失败列表不包含本轮已改 tracked 文件，但包含一个未跟踪的 `docs/reviews/turn1_gaps.md`。
