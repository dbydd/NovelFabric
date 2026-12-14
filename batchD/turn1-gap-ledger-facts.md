# turn1 gap ledger facts

## 结论

基于 `batchA/closure-review.md`、`batchB/post-batchB-triage.md`、`docs/reviews/turn1_gaps.md` 三份文档，可直接得出：

- **已被后续文档认定收口的 turn1 gaps**：`G-02 / G-05 / G-06 / G-07 / G-09 / G-10`
- **仍然是 open main blockers 的 gaps**：`G-01 / G-03 / G-04`
- **当前不是下一轮主 blocker 的次级项**：`G-08`（batchB 明确说当前可继续视为次级文档/bridge 边界清晰化问题）

---

## 可直接引用的事实（至少 6 条）

### 1) turn1 原始总判断并不是“未实现”，而是“基础强、业务完整性未收口”

> “Overall verdict: **yellow**”  
> “主线不是‘未开始’，而是处于 **foundation 很强、业务完整性未收口** 的阶段。”  
> — `docs/reviews/turn1_gaps.md`

这为后续“哪些 gap 属于收口、哪些仍是主 blocker”提供了基线：问题重点在**闭环与证据**，不是空壳实现。

### 2) G-02 在 turn1 初审里是明确的 P1 gap

> “**G-02** … **修复 browser acceptance fixture、默认 E2E 覆盖漂移，以及 QA contract 对关键资产缺失的兜底不足**”  
> — `docs/reviews/turn1_gaps.md`

turn1 对 G-02 的原始事实是：

> “`test_novel.txt` 缺失；`test:e2e` 默认覆盖小于文档声称范围；现有 contract test 主要回归 archive/字符串存在性，未能兜住 fixture 漂移”  
> — `docs/reviews/turn1_gaps.md`

而 Batch A 后续结论已改判为：

> “**G-02（acceptance fixture / QA contract）：已收口。** canonical fixture 已统一到 `fixtures/acceptance/test_novel.txt`...”  
> — `batchA/closure-review.md`

### 3) G-05 在 turn1 初审里是 canonical layout / fixture / tests 漂移

> “**G-05** … **修复 canonical layout / fixture / tests 三者不一致**”  
> — `docs/reviews/turn1_gaps.md`

turn1 对 G-05 的原始事实是：

> “`simulation/active-session.txt` required 但 fixture 无；`imports/normalized` 扫描目录未入 canonical layout”  
> — `docs/reviews/turn1_gaps.md`

Batch A 后续结论已改判为：

> “**G-05（workspace canonical layout / fixture / tests 漂移）：已收口。** `imports/normalized` 和 `simulation/active-session.txt` 已进入 canonical layout...”  
> — `batchA/closure-review.md`

### 4) G-06 在 turn1 初审里是 capability wiring 未打通

> “**G-06** … **把 knowledge capability 真正接到写路径/权限判断**”  
> — `docs/reviews/turn1_gaps.md`

turn1 对 G-06 的原始事实是：

> “knowledge 写路径更依赖通用 `files.write` / `project.manage`”  
> — `docs/reviews/turn1_gaps.md`

Batch A 后续结论已改判为：

> “**G-06（knowledge capability wiring）：已收口。** `rebuildKnowledgeIndex()` 和 `buildContextPack()` 现在都在 service 层显式要求 domain capability...”  
> — `batchA/closure-review.md`

### 5) G-10 在 turn1 初审里是 onboarding / verify 入口不清

> “**G-10** … **降低新人上手与完整验证的隐含知识**”  
> — `docs/reviews/turn1_gaps.md`

turn1 对 G-10 的原始事实是：

> “README/ROADMAP 口径漂移；无统一 full verify 入口；前置条件不足”  
> — `docs/reviews/turn1_gaps.md`

Batch A 后续结论已改判为：

> “**G-10（onboarding / verify 入口）：已收口。** `verify:quick` / `verify:full` 已加入脚本...”  
> — `batchA/closure-review.md`

### 6) Batch A 明确认定本轮 4 个指定 gap 已“实质收口”

> “本轮要求聚焦的 4 个 gap 已经**实质收口**：G-02 / G-05 / G-06 / G-10”  
> — `batchA/closure-review.md`

这说明至少到 Batch A 结束时，turn1 中 4 个 P1/P2 问题已不再属于继续阻塞 Batch B 的主问题。

### 7) Batch B 进一步把 G-07 与 G-09 也认定为已收口

> “Batch A+B 已可视为收口的 turn1 gaps 有 **G-02 / G-05 / G-06 / G-07 / G-09 / G-10**。”  
> — `batchB/post-batchB-triage.md`

其中新增收口的两项是：

> “**G-07** 已收口：`runtime materialize` 已真实落盘 workflow/acceptance model-role skeleton...”  
> — `batchB/post-batchB-triage.md`

> “**G-09** 已收口：external swarm golden fixtures 已落地并被测试消费...”  
> — `batchB/post-batchB-triage.md`

### 8) G-01 仍被后续文档认定为当前第一主 blocker

turn1 对 G-01 的原始定义是：

> “**G-01** … **关闭 canonical resource filling active gap，证明业务完整性而不只是 foundation 完成**”  
> — `docs/reviews/turn1_gaps.md`

而 Batch B 对其后续状态的直接判断是：

> “**G-01 canonical resource filling active gap — 仍是当前唯一被 QA/架构文档显式保留的 active completeness gap**”  
> — `batchB/post-batchB-triage.md`

这意味着 G-01 虽然已有更多测试/acceptance 证据，但**并未被认定收口**。

### 9) G-03 仍被后续文档认定为安全/权限主 blocker

turn1 对 G-03 的原始定义是：

> “**G-03** … **让 recall 默认只读本角色/授权共享，并有 redaction / cross-profile gating**”  
> — `docs/reviews/turn1_gaps.md`

turn1 的原始现状判断是：

> “当前 `memory.recall` 更像广域搜索，无显式 cross-profile 授权与脱敏”  
> — `docs/reviews/turn1_gaps.md`

Batch B 继续把它列为剩余高优先级 blocker：

> “**G-03 recall 权限 / redaction** — 这是明确的项目级权限硬约束...”  
> — `batchB/post-batchB-triage.md`

### 10) G-04 仍被后续文档认定为 story systems 主 blocker，但应拆子项处理

turn1 对 G-04 的原始定义是：

> “**G-04** … **把 Story systems 作为主题簇处理：要么下调状态文档表述，要么分别补齐 StoryGraph/RAG、StorySwarm、ReportAgent 的语义能力与证据**”  
> — `docs/reviews/turn1_gaps.md`

Batch B 继续将其列为剩余高优先级 blocker：

> “**G-04 story systems 主题簇** — 仍存在‘文档语义强于实现证据’的问题...”  
> — `batchB/post-batchB-triage.md`

同时给出更细的后续判断：

> “turn1 已明确建议把它拆成 StoryGraph/RAG、StorySwarm、ReportAgent 三个子项，其中 ReportAgent 子项更接近 P2”  
> — `batchB/post-batchB-triage.md`

### 11) Batch B 给出了剩余主 blocker 的明确排序

> “剩余高优先级 blocker gaps（按‘产品/发布阻断性’排序）建议保持为：  
> 1. **G-01** ...  
> 2. **G-03** ...  
> 3. **G-04** ...”  
> — `batchB/post-batchB-triage.md`

这条事实可直接作为当前 ledger 的优先级依据。

### 12) G-08 在本次 triage 中未进入主 blocker 集

turn1 中 G-08 原本是：

> “**G-08** metadata-only extensions 与真实 bridge/tool 注入边界不清”  
> — `docs/reviews/turn1_gaps.md`

而 Batch B 明确补充：

> “**G-08 仍未见新的收口证据，但它不在本次高优先级 triage 焦点内，当前可继续视为次级文档/bridge 边界清晰化问题，而非下一轮主 blocker。**”  
> — `batchB/post-batchB-triage.md`

---

## gap 状态台账

| Gap | turn1 原始状态 | 后续文档状态 | 结论 |
| --- | --- | --- | --- |
| G-01 | P1，canonical resource filling active gap | Batch B 仍列为 blocker #1 | **Open main blocker** |
| G-02 | P1，browser acceptance fixture / E2E / QA contract 漂移 | Batch A 明确“已收口” | **Closed** |
| G-03 | P1，recall 权限 / redaction 缺失 | Batch B 仍列为 blocker #2 | **Open main blocker** |
| G-04 | P1，Story systems 文档语义强于实现证据 | Batch B 仍列为 blocker #3 | **Open main blocker** |
| G-05 | P1，canonical layout / fixture / tests 漂移 | Batch A 明确“已收口” | **Closed** |
| G-06 | P1，knowledge capability wiring 未贯通 | Batch A 明确“已收口” | **Closed** |
| G-07 | P2，runtime materialize 与模型角色契约未完全对齐 | Batch B 明确“已收口” | **Closed** |
| G-08 | P2，metadata-only extensions 边界不清 | Batch B 说非本轮主 blocker | **Open, but secondary** |
| G-09 | P2，external swarm golden fixtures / artifact 契约不足 | Batch B 明确“已收口” | **Closed** |
| G-10 | P2，onboarding / verify 入口不清 | Batch A 明确“已收口” | **Closed** |

---

## 最小结论摘要

1. `docs/reviews/turn1_gaps.md` 给出的 turn1 关键问题，在后续文档里**不是全部仍然有效**。  
2. `batchA/closure-review.md` 已明确关闭：`G-02 / G-05 / G-06 / G-10`。  
3. `batchB/post-batchB-triage.md` 进一步明确关闭：`G-07 / G-09`。  
4. 到 Batch B 之后，**真正仍然作为 open main blockers 被保留的只有 `G-01 / G-03 / G-04`**。  
5. `G-08` 虽未见收口证据，但在后续 triage 中被降为**次级边界清晰化问题**，不是下一轮主 blocker。  
