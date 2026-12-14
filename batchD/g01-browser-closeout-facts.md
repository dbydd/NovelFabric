# browser closeout facts

1. `test/e2e/source-workflow.spec.ts` 的卡点不在导入上传本身，而是在真实工作流推进后的轮询等待：点击 `执行下一步` 后，`waitForWorkflowStepTerminal()` 先刷新状态，再等 `completed > previousCompleted` / `stepRunStatus===completed` / `done`，最后才会读 `.error-text`。
2. 这次超时最直接的等待目标是 `.error-text`（`locator('.error-text').last()`）；在 trace 里它多次等待满 120000ms 后超时，但页面并没有出现对应错误文本。
3. 当时 UI 状态仍停在 `workflow-20260616053915-b78a10a35b92`，`状态 running · 2/16`，`下一步 import.semantic`，`已完成 import.normalize / import.context-pack`。
4. 关键 selector 组合是：`directory imports` / 兜底 `文件管理` → `imports/source` → `选择小说文件` → `带入角色` → `创建真实工作流` → `执行下一步` → `刷新状态` → `验证结果`。
5. trace 里 `directory imports` + `/source inbox/i` 首次点击发生了 strict mode violation：同名匹配到两个元素（一个是 `mgr Source Inbox Close tab`，一个是精确的 `source inbox` 按钮）；这说明当前页面上确实存在“标签页/工作台”与“真正入口按钮”的同名冲突。
6. `source-workflow.spec.ts` 期望的工作流进度是 24 次循环内逐步完成 16 个 stage；但在 artifacts 中，实际可见只跑到 `2/16`，且 trace 中出现了 `running` 与 `failed` 的后端状态切换，说明后端/前端状态不同步或后端最终失败了。
7. `test-results/.playwright-artifacts-0/.../resources/*.json` 显示 stage 列表为 16 个，当前已完成的是 `import.normalize`、`import.context-pack`，下一步是 `import.semantic`；其中 `import.semantic` 标记为 `pi-task`，是第一个需要语义 runtime 的关口。
8. `scripts/browser-workflow-check.mjs` 与 `source-workflow.spec.ts` 存在明显脚本漂移：它走的是 `执行完整闭环`，循环 10 轮，切换 `aria/custom`，等待 `browser-chapter-XX.md` 和 `浏览器闭环章节 XX`；而 spec 走的是 `执行下一步` / `刷新状态` / `验证结果`，并检查 `.workflow-status-box` 的 step 状态。
9. `browser-workflow-check.mjs` 还把目标验证放在章节文件名与 `Bridge Live` 可见性上，而不是 workflow 状态盒或 verify 面板；这表明它更像另一条闭环演示脚本，不是当前 `source workflow` 的同一条控制流。
10. trace 页面最终正文里仍可见 `Bridge Live`、`Source Inbox`、`已写入 test_novel.txt`、`验证通过`、`暂无 verify issue`，说明导入与目录工作台已通，但卡在后续 workflow step 的推进/完成判定上。
