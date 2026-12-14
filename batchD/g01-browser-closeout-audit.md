# G-01 browser closeout blocker audit

日期：2026-06-16
范围：只读复核 `batchD/g01-pass-acceptance-evidence-result.md`、`test/e2e/source-workflow.spec.ts`、`scripts/browser-workflow-check.mjs`、`test-results/.playwright-artifacts-0/*`，并复查该次 Playwright 临时工作区内已落盘 workflow 状态文件。

## 结论先说

### 1. `npm run test:e2e:workflow` 离 PASS 还差什么

**还差根因修复，不是单纯加等待时间。** 当前浏览器工作流实际只走到 **2/16**：

- `import.normalize` 完成
- `import.context-pack` 完成
- **`import.semantic` 失败**
- 因此后续 `cards.* / knowledge.* / simulation.* / swarm.* / report.* / writing.*` 全部没机会执行，更不可能产出测试要求的 `swarm-output` / `report-artifact` / `writing-draft`

直接证据：

- e2e 临时工作区 state 文件显示最终状态为 `failed`，停在 `nextStageIndex: 2`，失败 stage 是 `import.semantic`，错误码为 `invalid_json_artifact`：
  - `/var/folders/dg/g1cgv__94tlf2x5yf0wwqhbc0000gn/T/nf-e2e-workspace-RYaDKY/.novelfabric/jobs/workflow-20260616053915-b78a10a35b92/state.json`
- 同一 job 的 trace 明确记录：
  - `workflow.stage.failed` on `import.semantic`
  - message: `Artifact 'pi stdout' is not valid JSON: Unexpected token '“' ...`
  - 路径：`.novelfabric/jobs/workflow-20260616053915-b78a10a35b92/trace.jsonl`
- 该 semantic task 的结果文件也是失败态：
  - `.novelfabric/tasks/workflow-workflow-20260616053915-b78a10a35b92-import.semantic/result.json`
  - `status: "failed"`
  - `notes[0]`: `pi runtime failed: Artifact 'pi stdout' is not valid JSON...`

对照测试期望：

- `test/e2e/source-workflow.spec.ts:100-115` 明确要求最终能看到并打开：
  - `swarm-output`
  - `report-artifact`
  - `writing-draft`
- 但当前 workflow 在第 3 步就失败，不可能满足这些断言。

---

### 2. 是等待逻辑问题、workflow 运行过慢，还是业务未完成？

**结论：主因是真实业务失败；次因是测试读取 UI 状态的等待逻辑有明显低效，会把失败暴露拖得很慢。不是 workflow 本身“只是太慢”。**

#### A. 主因：真实业务失败（`import.semantic` 输出契约没闭合）

证据链：

1. 计划确实创建成功，16 个 stage 已排好：
   - `test-results/.playwright-artifacts-0/traces/resources/3c4310ee9fdc448bceadb5ec48718155159bbf86.json`
2. 前两步真实推进成功：
   - `state.json` 与 `trace.jsonl` 都记录了 `import.normalize`、`import.context-pack` 完成
3. 第三步 `import.semantic` 真实失败：
   - `state.json` 中 `failedStage.code = "invalid_json_artifact"`
   - `failedStage.message` 指向 **pi stdout 不是合法 JSON**，而且内容里出现中文弯引号 `“`，说明模型输出没有严格满足 JSON schema/解析契约
4. `src/workflow/index.ts:1299-1335` 显示 `import.semantic` 的实现路径是：
   - `createSemanticImportTask(...)`
   - `runAgentTask(...)`
   - `materializeSemanticImportFromAgentTask(...)`
   也就是说失败发生在真实业务链路，不是 UI 假象
5. `src/agent-runtime/tasks.ts:430-520` 表明 agent task 会调用 `runPiEngineUntilSchemaValid(...)`；当前 task result 已落成 `failed`，说明不是浏览器没等到，而是 runtime 真失败

#### B. 次因：测试等待逻辑低效，严重放大耗时并掩盖根因

`test/e2e/source-workflow.spec.ts:145-149`：

```ts
const errorText = await page
  .locator(".error-text")
  .last()
  .innerText()
  .catch(() => "");
```

这里 `.error-text` **不存在时**，`innerText()` 会吃满 Playwright 默认超时。trace 里能看到多个 **120s** 空等：

- trace `call@46`：`waiting for locator('.error-text').last()`，从约 `05:39:15` 卡到 `05:41:15`
- trace `call@56`：再次卡约 `120s`
- trace `call@68`、`call@80`、`call@102`、`call@114`、`call@124` 同类现象

这与 `page.setDefaultTimeout(120_000)`（`test/e2e/source-workflow.spec.ts:31`）叠加后，导致**每次读快照都可能白白损失两分钟**。因此：

- 第 1 步其实很快完成，但测试晚了 2 分钟才继续
- 第 2 步也不是业务慢，而是测试又被 `.error-text` 空等拖住
- 真正的业务失败直到第 3 步才发生，但在 trace 里被大量“等不存在的错误节点”噪声稀释了

#### C. 不是“workflow 只是太慢”

从 network 时间序列看：

- `05:41:15` 第 1 次 `/workflow/step` 后，很快已完成 `import.normalize`
- `05:47:15` 第 2 次 `/workflow/step` 后，`05:47:17` 就已是 `2/16`、下一步 `import.semantic`
- `05:53:16` 第 3 次 `/workflow/step` 后，`05:53:35` 失败落盘

所以：

- 前两步并不慢，主要是测试读状态太慢
- 第三步约 19 秒后失败，属于**业务错误**，不是“多等会就过”

---

### 3. 下一刀应该改哪里（仅定位，不改代码）

#### 第一刀：先修真实 blocker —— `import.semantic` 的 JSON 输出/解析闭环

优先定位文件：

1. **`src/import/semantic.ts:117-166`**
   - semantic import task 的 prompt / output schema / citations / sourceAnchors 约束都在这里
   - 现在模型最终吐出的 `pi stdout` 不是合法 JSON，优先看这里的任务指令是否仍允许模型输出混入自然语言、中文弯引号、非 JSON 包裹文本

2. **`src/agent-runtime/tasks.ts:430-520`**
   - `runPiEngineUntilSchemaValid(...)` 的返回值如何取 `stdout`、如何判定“schema valid”、失败时如何保留原始输出证据，都在这条链路上
   - 当前报错是 `Artifact 'pi stdout' is not valid JSON`，说明 parse/normalize 边界值得先查

3. **`src/workflow/index.ts:1299-1335`**
   - `import.semantic` stage 本身的 orchestration 在这里
   - 修完 task/runtime 后，需要确认该 stage 对 semantic artifact 的物化与失败传播仍正确

**为什么先改这里：** 只要 `import.semantic` 不通，后面 13 个 stage 永远跑不到，浏览器 closeout 不可能 PASS。

#### 第二刀：再修 e2e 观察器，去掉 `.error-text` 的 120s 空等

优先定位文件：

- **`test/e2e/source-workflow.spec.ts:138-167`**（`readWorkflowSnapshot`）
- **`test/e2e/source-workflow.spec.ts:188-229`**（`waitForWorkflowStepTerminal`）

建议定位点：

- `.locator('.error-text').last().innerText()` 这一读法在节点不存在时会吞 120s
- 这里应该变成**非阻塞读取**，否则任何 workflow 都会被人工放慢数分钟，失败诊断也会被噪声淹没

这刀是**提速/提信噪比**，不是根因修复。

#### 第三刀：清理辅助脚本与当前 UI/测试契约的漂移

定位文件：

- **`scripts/browser-workflow-check.mjs:79-91`**

该脚本仍在点击：

- `Source Inbox`
- `执行完整闭环`

而当前正式 e2e spec/界面主路径使用的是：

- `真实工作流`
- `创建真实工作流`
- `执行下一步`

说明这个脚本更像旧路径/旁路证据，不是 `npm run test:e2e:workflow` 当前失败的直接根因，但会误导 closeout 证据收敛。

---

## 关键事实摘录

### Playwright 产物复盘

- trace: `test-results/.playwright-artifacts-0/traces/e2590cbf1791b2fa6ffc-e05f9997aae3f2f6c1ae.trace`
- network: `test-results/.playwright-artifacts-0/traces/e2590cbf1791b2fa6ffc-e05f9997aae3f2f6c1ae.network`

关键 timeline：

- `05:39:15` plan/start 成功，job 进入 `running 0/16`
- `05:41:15` 第 1 次 step，完成 `import.normalize`
- `05:47:15` 第 2 次 step，完成 `import.context-pack`
- `05:53:16` 第 3 次 step，进入 `import.semantic`
- `05:53:35` job 状态转为 `failed`

### 当前最接近根因的一条错误

来自 state / trace / task result 三处一致：

> `invalid_json_artifact: Artifact 'pi stdout' is not valid JSON: Unexpected token '“' ...`

这说明当前离 PASS 的最近缺口不是浏览器按钮，不是 bridge，不是前两步 workflow 编排，而是：

> **semantic import 的 pi 输出没有稳定收敛成可解析 JSON artifact。**

---

## 回答题面三问

### Q1. `npm run test:e2e:workflow` 当前离 PASS 还差什么？

差一个真实业务修复：**让 `import.semantic` 稳定产出合法 JSON artifact 并继续跑完剩余 13 个 stage**，最终让 UI 中出现 `swarm-output`、`report-artifact`、`writing-draft`。

### Q2. 是等待逻辑问题、workflow 运行过慢、还是真实业务未完成？

- **主因：真实业务未完成/失败**（`import.semantic` invalid JSON）
- **次因：测试等待逻辑有问题**（`.error-text` 不存在时每次白等 120s）
- **不是单纯 workflow 太慢**

### Q3. 下一刀应该改哪里？

1. **先改 `src/import/semantic.ts` + `src/agent-runtime/tasks.ts` + `src/workflow/index.ts` 的 `import.semantic` 闭环**
2. **再改 `test/e2e/source-workflow.spec.ts` 的 snapshot/error 读取逻辑**
3. **最后再收口 `scripts/browser-workflow-check.mjs` 与当前 UI 契约漂移**

---

## 补充说明

- 按题面要求尝试读取 `plan.md`，仓库根目录当前不存在该文件；已读取 `progress.md`。
- 本次审计未改业务代码；仅新增本报告文件。