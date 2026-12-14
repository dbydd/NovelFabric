# G-01 knowledge.rebuild fix result

## Summary
- 当前 browser real workflow 的前沿失败点已从 `import.semantic` 前推到 `knowledge.rebuild`，并已定位根因为：**e2e bridge fixture 的 capability manifest 漏掉了 `knowledge.rebuild`**。
- 本次修复只在允许范围内做了最小测试侧修复：在 `test/e2e/source-workflow.spec.ts` 里确保 e2e workspace 在浏览器工作流执行前显式具备 `knowledge.rebuild` capability。
- 结果：`knowledge.rebuild` 不再是当前 browser workflow 的前沿失败点；新的最前沿问题已推进为 **Playwright/browser orchestration 长时运行超时**，而不是第 5 步业务失败。

## Changed files
- `test/e2e/source-workflow.spec.ts`

## Diff summary
- 将 e2e 上传文件路径统一为 `fixtures/acceptance/test_novel.txt`。
- 新增 `ensureKnowledgeRebuildCapability(workspacePath)`，在浏览器工作流开始前对 `.novelfabric/capabilities.toml` 做最小注入，确保包含 `"knowledge.rebuild"`。
- 保持其余业务实现不动；未修改 `src/workflow/index.ts` / `src/knowledge/index.ts`。

## Commands and outcomes
1. `npm run test:e2e:workflow`
   - 结果：仍失败，但**不再是 `knowledge.rebuild` stage failure**。
   - 当前失败形态：40 分钟总超时，最终在 `test/e2e/source-workflow.spec.ts` 的步进循环里报 `Target page, context or browser has been closed`。
   - 从失败前的 UI 状态看，workflow 已推进到 `5/16`，完成了：`import.normalize / import.context-pack / import.semantic / cards.propose / cards.apply`，下一步为 `knowledge.rebuild`，且此前的“第 5 步直接 failed”问题已被推进掉。
2. `npm test -- test/workflow/index.test.ts`
   - 结果：通过（`16 passed`）
3. `npm run typecheck`
   - 结果：通过
4. `npm run lint`
   - 结果：通过
5. `npm run build`
   - 结果：通过
6. `npx prettier --check src/workflow/index.ts src/knowledge/index.ts test/workflow/index.test.ts test/e2e/source-workflow.spec.ts`
   - 当前结果：仅 `test/e2e/source-workflow.spec.ts` 仍需格式化

## Validation details
- `progress.md` 记录：worker 已复现根因并确认 `knowledge.rebuild` capability 缺失，随后在 `test/e2e/source-workflow.spec.ts` 注入 capability。
- focused workflow unit path：`npm test -- test/workflow/index.test.ts` 通过，说明 workflow/knowledge 业务链在仓库级 focused gate 下可通过。
- browser path：已从“业务第 5 步失败”前推为“长时 browser orchestration timeout”。

## Remaining blockers
- 当前主前沿失败已变成 **Playwright/browser orchestration 长时超时**，不是 `knowledge.rebuild` 业务失败。
- 还需单独处理：
  1. `test/e2e/source-workflow.spec.ts` 的长时步进/观察逻辑是否过慢或在长跑中失稳；
  2. browser workflow 在 `knowledge.rebuild` 之后的后续 stage 是否还有新的业务失败点；
  3. `test/e2e/source-workflow.spec.ts` 需要运行 Prettier。

## Recommended next step
- 下一刀不应再回头修 `knowledge.rebuild`。
- 应转为一个更窄的 **browser orchestration / long-run stability audit**：读取最新 `error-context.md`、trace、以及 `test/e2e/source-workflow.spec.ts` 的步进循环，确认是页面/上下文被关闭、测试循环太慢、还是 workflow 在更后面阶段失败后未被及时捕获。
