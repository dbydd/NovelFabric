## Review
- Correct:
  - `docs/reviews/turn1_gaps.md` 里 **G-01 的大方向判断仍成立**：它仍是 active completeness gap，但阻塞面已显著收窄，不再是“修红测/修 timeout”，而是 **PASS 级 browser closeout + canonical business-resource completeness proof**（`docs/reviews/turn1_gaps.md:66,81-111`; `batchD/g01-final-audit-verify.md:80-103`; `batchD/g01-final-audit-review.md:6-13`; `batchD/g01-pass-acceptance-evidence-result.md:96-106`）。
  - **G-04 仍应保留为开放主项**，但必须按“主题簇缩窄”来描述，而不是继续沿用旧的 blocker 叙事。`G-04a` 的 actor→agent 越权 memory 漏洞已修掉，且最小 context-pack 字段接线保留；但 broader StorySwarm/ReportAgent 证据面仍未补齐（`batchC/g04a-blocker-review.md:2-7,10,15-27`; `batchB/post-batchB-triage.md:13,17,31-39`）。
  - `turn1_gaps.md` 当前**表格与后续 batch 证据明显失配**：表格中的 G-02/G-03/G-05/G-06/G-07/G-09/G-10 仍写着初次审查时的旧状态，但后续 review 已实质收口或降级（`docs/reviews/turn1_gaps.md:64-75`; `batchA/closure-review.md:9-12,45`; `batchB/post-batchB-triage.md:2-8`; `batchC/g03-review.md:3-14`）。

- Blocker:
  - **G-02 / G-05 / G-06 / G-07 / G-09 / G-10 不应再作为“当前开放项”留在 turn1 index 主表里。**
    - **G-02 已收口**：canonical fixture、contract 兜底、browser 关键资产检查已补齐（`batchA/closure-review.md:9,45`; `batchB/post-batchB-triage.md:2-4`）。而 `turn1_gaps.md` 仍写 `test_novel.txt` 缺失，已失真（`docs/reviews/turn1_gaps.md:67,114-138`）。
    - **G-05 已收口**：canonical layout 已纳入 `imports/normalized` 与 `simulation/active-session.txt`，doctor/project/CLI tests 已覆盖（`batchA/closure-review.md:10,45`; `batchB/post-batchB-triage.md:2,4`）。`turn1_gaps.md` 仍保留旧漂移描述（`docs/reviews/turn1_gaps.md:70,194-215`）。
    - **G-06 已收口**：knowledge capability 已接入底层写路径，service deny/allow 测试已补，CLI 也有 deny 覆盖；剩余只是低风险 coverage debt，不是开放 blocker（`batchA/closure-review.md:11,30,45`; `batchB/post-batchB-triage.md:2,5`）。`turn1_gaps.md` 仍写“未贯通”已不 truthful（`docs/reviews/turn1_gaps.md:71,216-236`）。
    - **G-07 已收口**：`runtime materialize` 已真实落盘 model-role skeleton，review 明确 `overall verdict: 通过收口`（`batchB/g07-review.md:2-6,9-14`; `batchB/post-batchB-triage.md:7`）。`turn1_gaps.md` 仍写“默认配置不完整”作为开放 gap，不应继续保留（`docs/reviews/turn1_gaps.md:72,237-258`）。
    - **G-09 已收口**：golden fixtures、contract existence check、artifact 文档口径已对齐，review 明确“建议将 G-09 视为收口”（`batchB/g09-review.md:2-10`; `batchB/post-batchB-triage.md:8`）。`turn1_gaps.md` 仍写“缺 golden fixture”已过时（`docs/reviews/turn1_gaps.md:74,280-301`）。
    - **G-10 已收口**：`verify:quick` / `verify:full` 和 README/ROADMAP/QA 口径已对齐（`batchA/closure-review.md:12,45`; `batchB/post-batchB-triage.md:2,6`）。`turn1_gaps.md` 继续把它列为开放 gap 不 truthful（`docs/reviews/turn1_gaps.md:75,302-339`）。
  - **G-03 不应再保留为“开放主项”。** Batch C 的最小安全修复已经满足原主诉求：默认 own+shared、跨 profile gating、denied/redacted counts 已落地，review 明确 `Overall verdict: 通过` 且 `Blocker: 无`（`batchC/g03-review.md:3-14`）。剩余的是 richer source metadata / finer redaction semantics，适合降级成 follow-up note，而不是继续放在主 gap index。
  - **G-01 仍应保留为开放主项。** 即使代码侧已绿、kept-workspace pi acceptance 也已补入，仓内正式口径仍是 `PARTIAL`，browser closeout 仍未 PASS，canonical business completeness 仍未证明（`docs/reviews/turn1_gaps.md:66,81-111`; `batchD/g01-final-audit-verify.md:88-103`; `batchD/g01-pass-acceptance-evidence-result.md:96-100`）。
  - **G-04 仍应保留为开放主项。** 但应该改写为“G-04a blocker fixed; broader StorySwarm / ReportAgent evidence still open”，避免继续把已修复的 actor/agent auth 漏洞混在主叙事里（`batchC/g04a-blocker-review.md:2-7,15-27`; `batchB/post-batchB-triage.md:13,17,31-39`）。

- Note:
  - 对题目 1 的直接结论：
    - **G-02：已收口**
    - **G-05：已收口**
    - **G-06：已收口（剩余 coverage debt 非主 blocker）**
    - **G-07：已收口**
    - **G-09：已收口**
    - **G-10：已收口**
  - 对题目 2 的直接结论：
    - **G-03：不应再保留为开放主项；应降级为 follow-up note**
    - **G-04：应保留为开放主项，但需缩窄/拆分表述**
    - **G-01：应保留为开放主项**
  - 对题目 3 的建议：`turn1_gaps.md` 的 index 应改成更 truthful 的三层状态视图，而不是继续保留全量旧表：
    1. **Active primary gaps**：
       - `G-01` — code-green / PARTIAL；剩余 blocker 仅为 PASS-grade browser closeout 与 canonical business-resource completeness proof（`docs/reviews/turn1_gaps.md:81-111`; `batchD/g01-pass-acceptance-evidence-result.md:96-106`）。
       - `G-04` — G-04a auth blocker fixed；剩余为 broader StorySwarm context completeness / ReportAgent evidence gap（`batchC/g04a-blocker-review.md:15-27`）。
    2. **Closed / materially closed**：
       - `G-02 / G-05 / G-06 / G-07 / G-09 / G-10`（证据见 `batchA/closure-review.md:9-12,45`; `batchB/post-batchB-triage.md:2-8`; `batchB/g07-review.md:13-14`; `batchB/g09-review.md:8-10`）。
    3. **Downgraded follow-ups**：
       - `G-03` — main security issue closed; remaining source-metadata / richer redaction semantics only（`batchC/g03-review.md:3-14,20-22`）。
       - `G-08` — 本轮未见新的收口证据，也未见升格为主 blocker 的新事实；更适合作为 secondary runtime/bridge clarity follow-up，而不是与 G-01/G-04 并列的当前主开放项（`docs/reviews/turn1_gaps.md:73,259-279`）。
  - 额外建议：即便保留 `turn1_gaps.md` 作为历史聚合文档，也应至少把当前表格 `Current evidence` 全量刷新；现在它与正文后半段及 batchA/B/C/D 结论并存，容易误导后续 reader 以为 G-02/G-05/G-06/G-07/G-09/G-10 仍未处理（`docs/reviews/turn1_gaps.md:64-75`）。
