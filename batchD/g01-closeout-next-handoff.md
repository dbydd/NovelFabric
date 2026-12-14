# G-01 closeout next handoff

## 当前状态
- `npm test -- test/workflow/index.test.ts`：16/16 通过
- `npm run typecheck`：通过
- `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`：通过
- 结论：**G-01 已离开“修红测/修门禁”阶段**，当前代码侧基线已绿。

## 仍未 closeout 的 blocker
### 1. ownership boundary
- `src/workflow/index.ts` 的 `materializeWorkflowCloseoutArtifacts()` 仍在 `writing.apply` 中 deterministic 合成：
  - `memory/global/*`
  - `memory/chapters/*`
  - `memory/agents/*`
  - `timeline/branches/*`
- 这与 `docs/architecture/v4-canonical-resource-materialization-gap.md` 所要求的 model-backed / proposal-apply ownership boundary 仍冲突。

### 2. test evidence realism
- `test/workflow/index.test.ts` 的 writing closeout 路径仍手工写入：
  - `cards/characters/*`
  - `cards/rules/*`
  - `cards/scenes/*`
  - `cards/world/*`
- 并手工回写 `.novelfabric/jobs/<jobId>/artifacts.json`
- 这证明的是 fixture 造景，而不是 workflow 自产完整 canonical coverage。

### 3. closeout evidence / docs
- `docs/qa/v4-full-usability-acceptance.md` 仍把该项列为 active gap
- `docs/architecture/v4-canonical-resource-materialization-gap.md` 仍是 active gap 文档
- contract 仍锚定 partial coverage
- 仓内未见正式 `docs/qa/*g01*` closeout acceptance report

## 下一步建议（二选一，不要混成大包）
### 路线 A：ownership boundary 最小代码收口
只针对：
- `src/workflow/index.ts`
- `test/workflow/index.test.ts`

目标：
- 去掉 deterministic closeout resource synthesis
- 让 `memory/*` / `timeline/branches/*` 走受限 agent/proposal/apply 证据链
- 减少/移除 writing closeout test 对手工 `cards/*` 与 manifest 回写的依赖

### 路线 B：acceptance evidence / docs 收口
只针对：
- `docs/qa/v4-full-usability-acceptance.md`
- `docs/architecture/v4-canonical-resource-materialization-gap.md`
- `test/acceptance/v4-full-usability.contract.test.ts`
- 新增 `docs/qa/v4-g01-closeout-acceptance-<date>.md`

目标：
- 产出正式 acceptance report
- 对齐 active gap / contract / archive 口径
- 明确 current closeout status 与尚未完成的 ownership boundary

## 组织建议
- **不要再继续 timeout/flaky 修补。** 当前代码门禁已绿，这条线应结束。
- 下一位执行者必须在路线 A / 路线 B 之间先选一条，不要两条一起做成宽任务。
- 若目标是尽快推进 thread goal，优先走 **路线 B：acceptance evidence / docs 收口**，因为它能最快把当前状态从“修 bug”转成“正式收口判断”。
