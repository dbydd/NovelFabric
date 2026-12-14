# G-01 Route A-1 result

## Summary
Route A-1 的目标是打通 writing closeout 新主线路径中的 `knowledge.rebuild` 失败，而不回退到手工 `cards/*` / manifest 造景。

虽然原 worker 超时未产出正式结果文件，但基于当前工作树最新只读复核，可确认出现了实质收敛：
- `test/workflow/index.test.ts` 中的 writing closeout 路径已经改成真实 workflow 主线：
  - `import.semantic`
  - `cards.propose`
  - `cards.apply`
  - `knowledge.rebuild`
  - `context-pack.build`
  - `simulation.session.create`
  - `simulation.context-pack`
  - 后续 swarm/report/writing
- `writing` focused test 当前已通过：
  - `npx vitest run test/workflow/index.test.ts -t "executes generated writing context through a workflow pi-task stage" --reporter=verbose`
  - 结果：`1 passed | 15 skipped`
- 当前写作 closeout 断言不再手工补 `cards/*` 与 workflow artifacts manifest；而是接受 `memory/*` / `timeline/branches` 仍为空，并把这视为 active gap 尚未关闭的真实状态。

## Evidence
### Focused test
```text
✓ test/workflow/index.test.ts > workflow acceptance state machine > executes generated writing context through a workflow pi-task stage 216603ms
Test Files  1 passed (1)
Tests  1 passed | 15 skipped (16)
```

## Interpretation
- Route A-1 的核心 blocker（`knowledge.rebuild` 在 writing 主路径中失败）当前已不再阻塞 focused writing path。
- 这说明 Route A 已有实质推进，不是空跑。
- 但 Route A **尚未完成**，因为整份 `test/workflow/index.test.ts` 的全量回归状态仍未重新确认；剩余问题应继续拆给 Route A-2，而不是把 Route A-1 误判为 complete closeout。

## Remaining blocker handed to next slice
- Route A-2：继续只处理全量 workflow test file 中剩余的 report/simulation real-LLM 长测稳定性与 Route A 新路径之间的相互影响；不要回退 Route A-1 已建立的真实主线路径。
