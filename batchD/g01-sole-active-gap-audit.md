# G-01 sole-active-gap audit

日期：2026-06-16  
范围：只读综合 `docs/reviews/turn1_gaps.md`、`batchD/g01-pass-acceptance-evidence-result.md`、`batchD/g01-browser-closeout-audit.md`、`batchD/g01-browser-closeout-facts.md`、`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md`、`docs/qa/v4-full-usability-acceptance.md`，并参考根目录 `progress.md` 当前内容。

> 补充事实：题面要求读取 `plan.md`，但仓库根目录当前不存在该文件；`progress.md` 仍停留在 G-04c 进行中叙事，不能作为当前 gap 状态真相源。

## 结论先说

### 1) 现在 G-01 的最 truthful blocker 是什么

**最 truthful 的 blocker 不是“再补一点 browser evidence”，也不是“再修一下 timeout”，而是：浏览器真实闭环在第一个语义 runtime 关口 `import.semantic` 就因为 `pi stdout` 不是合法 JSON 而失败，导致 PASS 级 browser closeout 无法成立；与此同时，现有 kept-workspace pi acceptance 只证明了 `import/context-pack + saved semantic output`，还没有形成一条能覆盖 canonical cards/memory/timeline/simulation/report/writing 的 PASS 级真实业务路径。**

这两个面向里，**更根的单点阻塞**是前者：`import.semantic` 的 JSON 输出/解析闭环没闭合。因为它一旦失败，浏览器路径就停在 2/16，后续 canonical business resources 根本没有机会在 browser closeout 中被证明出来。

直接证据：

- 当前状态总账已经把 G-01 收窄为 **“PASS 级 browser closeout + canonical business-resource completeness / archive closeout evidence”**，并明确说代码侧基线和 kept-workspace pi acceptance 已补齐，但正式 closeout 仍未成立：`docs/reviews/turn1_gaps.md:68`, `docs/reviews/turn1_gaps.md:101-130`。
- kept-workspace pi acceptance 已通过，但它自己也承认只证明了 `import/context-pack + semantic output`，**不等于** PASS 级 canonical business completeness：`batchD/g01-pass-acceptance-evidence-result.md:3-5`, `batchD/g01-pass-acceptance-evidence-result.md:97-100`；`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md:73-82`；`docs/qa/v4-full-usability-acceptance.md:79-84`。
- browser closeout 的根因审计已经定位到真实业务失败，而非单纯慢：工作流实际只跑到 **2/16**，失败 stage 是 `import.semantic`，错误码 `invalid_json_artifact`，错误内容是 **`Artifact 'pi stdout' is not valid JSON: Unexpected token '“' ...`**：`batchD/g01-browser-closeout-audit.md:10-27`, `batchD/g01-browser-closeout-audit.md:44-60`, `batchD/g01-browser-closeout-audit.md:175-197`。
- `batchD/g01-browser-closeout-facts.md` 也确认 UI 看到的是 `running · 2/16`，下一步就是 `import.semantic`，且它是第一个需要语义 runtime 的 pi-task 关口：`batchD/g01-browser-closeout-facts.md:5`, `batchD/g01-browser-closeout-facts.md:8-11`。

因此，**当前唯一主开放项 G-01 的最诚实表述**应是：

> **浏览器真实闭环卡死在 `import.semantic` 的 JSON artifact 契约失败；在这没修通前，browser PASS closeout 和 full canonical business completeness 都不可能成立。**

---

### 2) 哪些旧叙事不该再复用

以下旧叙事现在都应停止复用：

#### A. “G-04 仍是主 blocker / StorySwarm 主实现还没收口”

这已经不成立。

- 当前 gap ledger 已明确：**当前主开放项仅 G-01**；`G-04` 已降级为 follow-up，且其主实现项已完成，仅剩 `ReportAgent evidence gap` 作为次级项：`docs/reviews/turn1_gaps.md:68-76`, `docs/reviews/turn1_gaps.md:93-94`, `docs/reviews/turn1_gaps.md:191-216`。
- 根目录 `progress.md` 仍写着 `G-04c structured round outputs (M4)` in-progress：`progress.md:3-9`。这说明 `progress.md` 已滞后，**不能再拿它驱动当前主 blocker 叙事**。

#### B. “G-01 还是基础没绿 / 主要是在修红测、修 timeout”

这也不成立。

- `docs/reviews/turn1_gaps.md` 已明确说：**不要再把 G-01 当成‘修红测/修 timeout’问题；这一阶段已结束**：`docs/reviews/turn1_gaps.md:126-130`。
- browser 审计进一步说明：等待逻辑低效是次因，**主因是真实业务失败**，不是“再等等就会过”：`batchD/g01-browser-closeout-audit.md:44-60`, `batchD/g01-browser-closeout-audit.md:91-99`, `batchD/g01-browser-closeout-audit.md:187-197`。

#### C. “当前主要 blocker 仍是 cards substantive / allowed-empty canonical roots”

这已过时。

- 现有 review 已明确：Route A1 已把 `cards.propose` 从 deterministic closeout 产物降为 scaffold/proposal shell；之后 cards substantive 线已经把 canonical cards 推过 earlier scaffold/world-only 弱证据状态；Route A2 也把 `memory/*` 与 `timeline/branches/*` 推过 earlier allowed-empty-only 状态：`docs/reviews/turn1_gaps.md:130`, `docs/qa/v4-full-usability-acceptance.md:72-73`。
- 所以“allowed-empty blocker”与“cards substantive 仍是主要 blocker”的旧口径都不应复用：`docs/reviews/turn1_gaps.md:130`。

#### D. “browser evidence 还是完全没有 / 只能泛泛地说没跑通”

这也不准确。

- 现在已经不是“没有 browser evidence”，而是**有真实 Playwright trace/network 和临时工作区 state/trace/task result 证据，但结论是失败且根因已缩窄**：`batchD/g01-pass-acceptance-evidence-result.md:82-100`, `docs/qa/v4-g01-closeout-acceptance-2026-06-16.md:64-82`。
- 因而不该再回到“N/A-heavy”或“browser evidence missing”式泛化叙事：`batchD/g01-pass-acceptance-evidence-result.md:103-106`。

#### E. “workflow 只是太慢，多加等待时间就能 closeout”

不该再这么说。

- 审计已定性：**不是单纯 workflow 太慢**；前两步不是业务慢，第三步是 `import.semantic` 在约 19 秒后真实失败：`batchD/g01-browser-closeout-audit.md:91-99`, `batchD/g01-browser-closeout-audit.md:175-197`。
- `.error-text` 的 120s 空等只是在**放大耗时和掩盖根因**，不是 closeout 的真实 blocker：`batchD/g01-browser-closeout-audit.md:61-89`。

---

### 3) 下一刀最小实现/验证切口应是什么

**最小且最有效的下一刀，不是去做“全量 canonical 完整性大扫除”，而是先只打通 browser real path 的第一个语义关口：修 `import.semantic` 的 JSON 输出/解析闭环，然后立刻用 `npm run test:e2e:workflow` 复跑，验证工作流能从 2/16 越过第 3 步。**

最小切口建议分成两层：

#### 第一刀：实现切口

只聚焦 `import.semantic` 闭环，不扩散到 G-04 或全量 report/writing 重构。

优先文件，已有审计明确给出：

1. `src/import/semantic.ts` —— 收紧 semantic task prompt / output schema / JSON-only 约束；
2. `src/agent-runtime/tasks.ts` —— 检查 `runPiEngineUntilSchemaValid(...)` 对 `stdout` 的提取、重试、schema 判定与失败证据保留；
3. `src/workflow/index.ts` —— 确认 `import.semantic` stage 的 orchestration / failure propagation / materialization 路径与上面两者一致。

证据来源：`batchD/g01-browser-closeout-audit.md:103-119`, `batchD/g01-browser-closeout-audit.md:197-199`。

#### 第二刀：验证切口

实现后**先跑单一最关键验证**，不要马上追求 archive 全收口：

- 复跑 `npm run test:e2e:workflow`；
- 首要验收条件不是“一次性全部归档完成”，而是：
  1. browser workflow 不再停在 `2/16` / `import.semantic`；
  2. 不再出现 `invalid_json_artifact` / `Unexpected token '“'`；
  3. UI/trace/state 至少推进到后续 stage，并有机会产出 spec 期待的 `swarm-output`、`report-artifact`、`writing-draft`。

为什么这是最小切口：

- 只要 `import.semantic` 还挂，后面 13 个 stage 全都没有验证价值；
- 一旦它通了，G-01 就会从“卡在第一语义关口”前移为“后续哪类 canonical business resource 还缺 PASS 证据”的更真实后续问题；
- 这能把当前最大不确定性快速消掉，而不是继续在宏大 closeout 叙事里打转。

#### 第三刀：仅作次级提速，不要与根因修复混淆

在 `test/e2e/source-workflow.spec.ts` 中把 `.error-text` 的读取改成非阻塞，避免 120s 空等。这个切口应当做，但它是**提高信噪比/缩短反馈回路**，不是 G-01 主 blocker 的根治。

证据：`batchD/g01-browser-closeout-audit.md:61-89`, `batchD/g01-browser-closeout-audit.md:121-136`。

---

## 推荐的最终口径

如果要把当前状态压缩成一句最稳妥的话，应写成：

> **G-01 现在唯一还值得称为主 blocker 的点，是 browser 真闭环在 `import.semantic` 的 JSON artifact 契约上真实失败；旧的 G-04 主阻塞、allowed-empty/cards substantive 主阻塞、以及“只是 timeout/多等一会”的叙事都该退场。下一刀最小切口是只修 `import.semantic` 闭环并立刻复跑 `npm run test:e2e:workflow`，先把 browser path 从 2/16 推过第一个语义 runtime 关口。**

## 审计结论

- 当前主开放项：**仅 G-01**（`docs/reviews/turn1_gaps.md:93-94`）
- 当前最 truthful blocker：**`import.semantic` invalid JSON artifact 导致 browser closeout 卡死，继而无法形成 PASS 级 canonical business completeness 证据**
- 不应再复用的旧叙事：**G-04 主 blocker、修 timeout、cards substantive/allowed-empty 主 blocker、browser evidence 完全缺失、workflow 只是太慢**
- 下一刀最小切口：**先修 `import.semantic` JSON 输出/解析闭环，再复跑 `npm run test:e2e:workflow`；`.error-text` 轮询优化只算次级提速项**
