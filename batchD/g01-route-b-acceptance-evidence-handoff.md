# G-01 Route B handoff: acceptance evidence / docs closeout

## 目标
在**不伪造“G-01 已 closeout”**的前提下，把当前真实状态正式落盘并对齐 QA / contract / archive / acceptance report 口径。

当前已确认事实：
- `npm test -- test/workflow/index.test.ts`：16/16 通过
- `npm run typecheck`：通过
- `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`：通过
- 但 G-01 **仍未 closeout**，因为：
  1. `materializeWorkflowCloseoutArtifacts()` 仍 deterministic 合成 `memory/*` / `timeline/branches/*`
  2. `test/workflow/index.test.ts` 仍手工补 `cards/*` 与 artifacts manifest
  3. QA / contract / archive 仍把该项视为 active gap / partial coverage

## 本 handoff 不做什么
- 不修改 `src/workflow/index.ts`
- 不继续修 timeout / flaky / retry
- 不改 `test/workflow/index.test.ts`
- 不新增 StoryGraph / StorySwarm / ReportAgent 功能
- 不回头重做 G-02 / G-03 / G-04 / G-05 / G-06 / G-07 / G-09 / G-10

## 建议变更范围
只允许在以下范围内工作：
- `docs/qa/v4-full-usability-acceptance.md`
- `docs/architecture/v4-canonical-resource-materialization-gap.md`
- `test/acceptance/v4-full-usability.contract.test.ts`
- 新增 `docs/qa/v4-g01-closeout-acceptance-2026-06-16.md`（或同义命名）
- 如需引用现状，可读取：
  - `batchD/g01-post-green-review.md`
  - `batchD/g01-post-green-verify.md`
  - `batchD/g01-closeout-next-handoff.md`
  - `docs/reviews/turn1_gaps.md`

## 这条路线的定义
Route B 的目标不是宣称“G-01 已关账”，而是把当前状态从：
- “active gap + 历史 partial coverage + 无正式 acceptance report”

推进成：
- “代码侧已绿、但 closeout 仍被 ownership-boundary 阻塞；该阻塞与证据状态已被 QA/contract/report 清晰记录”

## 必须完成的事情
### 1. QA 文档对齐当前真实状态
更新 `docs/qa/v4-full-usability-acceptance.md`：
- 保留 active gap 仍未关闭这一事实；
- 明确新增一段状态说明：
  - workflow/code-side gates 当前已绿；
  - `workflow verify` / focused workflow tests 已通过；
  - 但 deterministic semantic projection 与 test-scaffolded canonical resources 仍阻止 closeout；
- 不要把 active gap 误改成 closed；
- 应把“为什么还没 closeout”写成 reviewer/verifier 可复盘的清单。

### 2. 架构 gap 文档补最新状态
更新 `docs/architecture/v4-canonical-resource-materialization-gap.md`：
- 追加“latest evidence / latest status”段落；
- 明确当前已经具备：
  - workflow closeoutCoverage
  - `writing.apply` materializes memory/timeline artifacts
  - workflow tests currently green
- 但 gap 仍 open，原因是：
  - ownership boundary 未满足
  - cards 仍依赖 test-scaffold / deterministic path
- 不要把文档归档；只更新状态。

### 3. contract 调整为“不得误报 closeout”
更新 `test/acceptance/v4-full-usability.contract.test.ts`：
- 仍允许 partial-coverage archive 作为历史事实存在；
- 但要增加对最新 QA 文档状态的检查，确保仓库不会误把 G-01 写成 closed；
- 可以要求 acceptance 文档显式包含类似：
  - code-side gates green
  - active gap remains open
  - ownership boundary blocker
  - acceptance report path
- 目标是把 contract 从“只知道 partial archive 存在”升级成“也知道当前状态是 code-green-but-not-closed”。

### 4. 新增正式 acceptance report
新增一份：
- `docs/qa/v4-g01-closeout-acceptance-2026-06-16.md`

内容按 `docs/qa/templates/acceptance-report.md` 填，但 **Result** 必须诚实写：
- `PASS / FAIL / PARTIAL: PARTIAL`
- `Implemented gaps closed:` 写明代码侧 workflow/test/typecheck/prettier 已绿
- `Remaining gaps:` 写明 ownership-boundary / test evidence realism / active gap not closed
- `Follow-up owner:` 指向下一轮 Route A（ownership-boundary）

若某些字段当前无法给出真实值：
- 不要伪造；
- 用 `N/A (not produced in this closeout status pass)` 或同义诚实标注；
- 但要保证模板字段完整存在。

## 推荐验证命令
至少运行：
```bash
npm run test:contracts
npx prettier --check docs/qa/v4-full-usability-acceptance.md docs/architecture/v4-canonical-resource-materialization-gap.md test/acceptance/v4-full-usability.contract.test.ts docs/qa/v4-g01-closeout-acceptance-2026-06-16.md
```

若涉及更多文档 lint/format 约束，再按仓库现状补最小命令。

## Definition of done
Route B 可完成，当且仅当：
1. QA 文档清晰记录“代码侧已绿，但 G-01 仍未 closeout”的当前真相；
2. canonical gap 文档补上 latest status，且仍保持 open；
3. contract 不再只锚定旧 partial archive，而能约束“不得误报已 closeout”；
4. 仓内新增一份正式 acceptance report，结果诚实为 PARTIAL；
5. `npm run test:contracts` 通过；
6. 相关文档/测试文件格式检查通过。

## 交付提醒
- 这条路线结束后，thread goal 中的 G-01 将不再是“状态不明”，而会变成“明确部分收口 + 明确剩余 ownership-boundary follow-up”。
- 真正关闭 G-01 仍需后续 Route A。