# G-01 Route A1 status refresh result

## Summary

已按要求只刷新 G-01 blocker 状态文案，不改代码，不把 G-01 误报为关闭。

## Changed files

- `docs/qa/v4-full-usability-acceptance.md`
- `docs/architecture/v4-canonical-resource-materialization-gap.md`
- `docs/qa/v4-g01-closeout-acceptance-2026-06-16.md`
- `docs/reviews/turn1_gaps.md`
- `batchD/g01-route-a-refreshed-handoff.md`
- `batchD/g01-route-a1-status-refresh-result.md`

## What changed

1. 把文档中已过时的 blocker 表述从“`cards.propose` still performs deterministic core synthesis”更新为：
   - Route A1 已将 `cards.propose` 降格为 scaffold/proposal shell；
   - 旧的 deterministic semantic closeout claim 不再是最新真相；
   - 但这仍不等于 G-01 closeout，因为 canonical cards 仍缺 full closeout evidence。
2. 保持 G-01 状态为 open / `PARTIAL`，未改成 closed / pass。
3. 把主要剩余 blocker 明确收敛到：
   - `memory/*` / `timeline/branches/*` 仍只有 allowed-empty 级别证明；
   - 缺少 real-path model/proposal-backed filling evidence；
   - acceptance evidence 因此仍然只是 `PARTIAL`。
4. 可选同步更新了 `batchD/g01-route-a-refreshed-handoff.md`，避免 handoff 文案继续传播旧 blocker 叙事。

## Commands run

1. `npx prettier --check docs/qa/v4-full-usability-acceptance.md docs/architecture/v4-canonical-resource-materialization-gap.md docs/qa/v4-g01-closeout-acceptance-2026-06-16.md docs/reviews/turn1_gaps.md batchD/g01-route-a-refreshed-handoff.md`
   - 第一次失败：`batchD/g01-route-a-refreshed-handoff.md` 有格式问题。
2. `npx prettier --write batchD/g01-route-a-refreshed-handoff.md`
   - 成功修复 handoff 文档格式。
3. `npx prettier --check docs/qa/v4-full-usability-acceptance.md docs/architecture/v4-canonical-resource-materialization-gap.md docs/qa/v4-g01-closeout-acceptance-2026-06-16.md docs/reviews/turn1_gaps.md batchD/g01-route-a-refreshed-handoff.md`
   - 全部通过。
4. `git diff --cached --name-only`
   - 无 staged 文件输出。

## Validation evidence

- `docs/qa/v4-full-usability-acceptance.md`：已改为 Route A1 把 `cards.propose` 降格为 scaffold/proposal shell，且结果仍是 `PARTIAL`。
- `docs/architecture/v4-canonical-resource-materialization-gap.md`：已改为 Route A1 已收紧旧 deterministic 叙事，但 gap 仍 open，主剩余 blocker 为 memory/timeline filling evidence。
- `docs/qa/v4-g01-closeout-acceptance-2026-06-16.md`：结果仍为 `PARTIAL`，remaining gaps 已更新为 cards 侧 shell-only + memory/timeline allowed-empty。
- `docs/reviews/turn1_gaps.md`：已把下一优先级更新为 memory/timeline real-path evidence，明确停止复用旧 deterministic blocker 叙事。
- `batchD/g01-route-a-refreshed-handoff.md`：已同步标注 Route A1 已完成文案收口，后续优先 Route A2 / cards closeout evidence follow-up。

## Residual risks

- 本次仅刷新状态文案，**没有**新增 `memory/*` / `timeline/branches/*` real-path filling evidence。
- 因此 G-01 仍然只能诚实维持为 open / `PARTIAL`。
- 工作树里原本存在大量非本任务修改；本次未触碰这些文件，但 `git status` 仍会显示其他既有改动。

## Diff summary

本次变更仅更新指定文档与可选 handoff 文档的 G-01 状态口径：停止把 `cards.propose` 描述为“仍 performs deterministic core synthesis”，改为 Route A1 已将其降格为 scaffold/proposal shell；同时保留 G-01 未关闭、acceptance 仍为 `PARTIAL`，并把主要剩余 blocker 收敛为 `memory/*` / `timeline/branches/*` 缺 real-path filling evidence。
