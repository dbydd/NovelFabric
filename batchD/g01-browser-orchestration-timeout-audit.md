# browser orchestration timeout audit

日期：2026-06-16  
范围：只读复核 `test/e2e/source-workflow.spec.ts`、`test-results/source-workflow-source-wor-c9794-hrough-the-browser-controls/error-context.md`，并结合当前总账 `batchD/g01-knowledge-rebuild-fix-result.md`、`docs/qa/v4-full-usability-acceptance.md`。  
补充：题面要求读取 `plan.md`，但仓库根目录当前不存在该文件；已读取 `progress.md`，但其内容仍停留在 G-04c，不能作为本问题的最新真相源。

## 先说结论

### 1) 当前最 truthful 的 browser closeout blocker 是什么

**当前最 truthful 的 blocker，已经不是 `import.semantic` 或 `knowledge.rebuild` 的前沿业务失败，而是：`test:e2e:workflow` 的 Playwright 步进/观察器在长跑场景下没有及时、低成本地感知 workflow 已推进到后续 stage，最终先把 40 分钟总超时耗尽，随后才出现 `Target page, context or browser has been closed`。**

更准确地说：

- 浏览器中的真实 workflow **至少已经推进到 `6/16`**，并且 `knowledge.rebuild` 已经进入“已完成”列表；当前下一步是 **`context-pack.build`**，而不是 earlier frontier 的 `import.semantic` / `knowledge.rebuild`：`test-results/source-workflow-source-wor-c9794-hrough-the-browser-controls/error-context.md:273-294`。
- 同一页面快照里还能看到：
  - 状态：`running · 6/16`
  - `step completed`
  - `验证通过 / 暂无 verify issue`
  这说明**当前已见证据不足以把主因指向某个明确的后续业务 stage failure**，反而更像测试 harness 没有高效跟上真实状态变化：`error-context.md:273-297`。
- 当前总账也已明确：`knowledge.rebuild` 前沿失败已被推走，新的前沿问题是 **40 分钟总超时 + 最终 page/context/browser close**，而不是第 5 步业务失败：`batchD/g01-knowledge-rebuild-fix-result.md:17-20,37-46`。
- QA 总账仍把 G-01 保持为 `PARTIAL`，其中 blocker 3 也明确写的是 **browser-backed closeout evidence still incomplete**，不是再次点名 `import.semantic` 或 `knowledge.rebuild`：`docs/qa/v4-full-usability-acceptance.md:77-84`。

所以，当前最诚实的口径应当是：

> **browser closeout 目前卡在 Playwright orchestration / observation stability，而不是已经被证实的某个新的后续 workflow stage 业务失败。**

---

### 2) 应优先修测试观察器/步进循环，还是更后续 workflow stage？

**应优先修测试观察器/步进循环。**

原因不是“后续 stage 一定没问题”，而是：**就当前可验证证据而言，我们还没有拿到一个足够可信的后续 stage 根因；相反，测试观察器本身已经有明确、可复现、可解释的低效/失真点。**

#### 直接证据

1. `source-workflow.spec.ts` 的主循环完全依赖 UI snapshot 判定是否继续推进：`test/e2e/source-workflow.spec.ts:68-86`。
2. `readWorkflowSnapshot()` 每次都会读取：
   - `body.innerText()`
   - `.workflow-status-box`
   - `.error-text`
   其中 `.error-text` 的读取方式是：

   ```ts
   await page.locator(".error-text").last().innerText().catch(() => "")
   ```

   见 `test/e2e/source-workflow.spec.ts:154-183`。
3. 当前页面快照里并没有可见 `.error-text` 失败文本，反而显示 `验证通过 / 暂无 verify issue`：`error-context.md:295-297`。这意味着该读取在“不存在错误节点”的常态路径上，很容易白吃 Playwright 默认超时。
4. 该 spec 还设置了：
   - `page.setDefaultTimeout(120_000)`：`test/e2e/source-workflow.spec.ts:31`
   - 总超时 `2_400_000ms`（40 分钟）：`test/e2e/source-workflow.spec.ts:21-22,30`

   在这种配置下，**任何一次 snapshot 读取若被不存在的 locator 拖满 120 秒，都会严重扭曲整条闭环的推进速度和根因暴露顺序**。
5. 最新 `error-context.md` 已经说明 workflow 真状态至少到了 `6/16`，即：
   - 已完成：`import.normalize / import.context-pack / import.semantic / cards.propose / cards.apply / knowledge.rebuild`
   - 下一步：`context-pack.build`
   - 仍处于 `running`
   见 `error-context.md:273-294`。

#### 这意味着什么

- **现在去优先修后续 workflow stage，证据还不够干净。**
- 先把观察器修到“能快速、低噪声地报告哪个 stage 真卡住/真失败”，才能判断下一刀是否该转向 `context-pack.build`、`simulation.*`、`swarm.*` 或更后面的 `report/writing`。
- 否则会继续重复一种失真叙事：**测试先超时，浏览器再被关闭，但真实 workflow 其实已经继续往前跑了。**

因此优先级应该是：

1. **先修 `test/e2e/source-workflow.spec.ts` 的观察器/步进循环**，让它能准确暴露“第一个真实失败/卡住的后续 stage”；
2. **再根据修正后的 fresh rerun 结果**，决定是否进入 `context-pack.build` 或更后续 stage 的实现排障。

---

### 3) 下一刀最小切口应落在哪个文件

**最小切口应优先落在 `test/e2e/source-workflow.spec.ts`。**

具体是这几段：

- 主步进循环：`test/e2e/source-workflow.spec.ts:68-86`
- `readWorkflowSnapshot()`：`test/e2e/source-workflow.spec.ts:154-183`
- `waitForWorkflowStepTerminal()`：`test/e2e/source-workflow.spec.ts:204-245`
- `refreshWorkflowStatusFromUi()`：`test/e2e/source-workflow.spec.ts:248-253`

#### 为什么不是先改后续业务代码

因为当前最新可见证据只告诉我们：

- workflow 已到 `6/16`
- `knowledge.rebuild` 已经过去
- 当前下一步是 `context-pack.build`
- 页面仍显示 `running`
- 页面未给出 verify issue

见 `error-context.md:273-297`。

这还**不足以**证明 `context-pack.build` 或更后续 stage 已经业务失败；但已经**足以**证明当前测试 harness 无法高质量地完成长跑观察。

#### 这一刀最小要解决的不是“让测试变松”，而是“让观察更真实”

建议修复方向（只作定位，不改代码）：

1. **把 `.error-text` 读取改为非阻塞/存在性判断优先**，不要在缺省无错误节点时吞掉 120 秒；对应位置：`test/e2e/source-workflow.spec.ts:161-165`。
2. **让 `waitForWorkflowStepTerminal()` 更依赖明确的进度变化和状态字段，而不是频繁整页抓取大块 innerText**；对应位置：`test/e2e/source-workflow.spec.ts:204-245`。
3. **在 page/context 被关闭前，先尽可能落一份更小、更聚焦的最后状态证据**，避免最终只剩 `Target page, context or browser has been closed` 这种二次错误表象。

---

## 证据摘录

### A. spec 当前如何驱动 workflow

- 24 次循环逐步点击“执行下一步”：`test/e2e/source-workflow.spec.ts:68-86`
- 每步依赖 `waitForWorkflowStepTerminal()` 判定 advanced/done/failed：`test/e2e/source-workflow.spec.ts:80-85,204-245`
- snapshot 读取包含 `.error-text`：`test/e2e/source-workflow.spec.ts:154-183`

### B. 最新 page snapshot 实际显示到哪里

来自 `error-context.md`：

- `Test timeout of 2400000ms exceeded`：`error-context.md:14-16`
- workflow UI 状态：`running，进度 6/16，下一步 context-pack.build，step completed`：`error-context.md:272-294`
- 已完成列表包含 `knowledge.rebuild`：`error-context.md:293-294`
- verify 区显示 `验证通过 / 暂无 verify issue`：`error-context.md:295-297`

### C. 当前总账如何描述这一前沿

- `knowledge.rebuild` 已不再是前沿失败，最新失败形态是 `40 分钟总超时`，最终在 spec 步进循环里报 page/context/browser close：`batchD/g01-knowledge-rebuild-fix-result.md:17-20,37-46`
- G-01 仍 open，但 blocker 表述是 browser closeout incomplete，不是回退到 earlier semantic/knowledge frontier：`docs/qa/v4-full-usability-acceptance.md:77-84`

---

## 对题面三问的直接回答

### Q1. 当前最 truthful 的 browser closeout blocker 是什么？

**是 `test/e2e/source-workflow.spec.ts` 的 browser orchestration / observation loop 在长跑场景下失真：真实 workflow 已推进到 `6/16`、跨过 `knowledge.rebuild`，但测试仍在 40 分钟总超时内没能可靠收敛到“下一个真实卡点”，最终只留下 `Target page, context or browser has been closed`。**

### Q2. 应优先修测试观察器/步进循环，还是更后续 workflow stage？

**优先修测试观察器/步进循环。**  
因为当前证据已足以证明 harness 观察失真，但还不足以证明 `context-pack.build` 或更后续 stage 的具体业务根因。

### Q3. 下一刀最小切口应落在哪个文件？

**`test/e2e/source-workflow.spec.ts`。**  
优先切 `readWorkflowSnapshot()`、`waitForWorkflowStepTerminal()` 和主步进循环；先把观察器修成“能真实暴露后续 stage 根因”的状态，再决定是否下钻到具体 workflow stage 实现。

---

## 最终判断口径

如果要压缩成一句话，当前最稳妥的表达是：

> **`import.semantic` 与 `knowledge.rebuild` 前沿失败都已被推走；当前 browser closeout 最真实的 blocker 是 Playwright 长跑观察器本身，而不是已经确认的后续业务 stage 回归。下一刀最小切口应先落在 `test/e2e/source-workflow.spec.ts`，把步进/轮询链路修实，再用 fresh rerun 暴露真正的 post-knowledge stage 根因。**
