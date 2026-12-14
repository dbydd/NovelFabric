## Review
- Correct: Batch A+B 已可视为收口的 turn1 gaps 有 **G-02 / G-05 / G-06 / G-07 / G-09 / G-10**。
  - **G-02** 已收口：Batch A 复核明确指出 canonical fixture、browser 关键资产、acceptance report template 字段检查已补齐，且 `test:e2e:workflow` 绑定到 `fixtures/acceptance/test_novel.txt`（`batchA/closure-review.md:7-12`）。
  - **G-05** 已收口：canonical layout 已纳入 `imports/normalized` 与 `simulation/active-session.txt`，doctor/project/CLI tests 补齐（`batchA/closure-review.md:9-12`）。
  - **G-06** 已收口：knowledge capability 已进入 service 写路径并补 deny/allow 测试（`batchA/closure-review.md:10-11`）。
  - **G-10** 已收口：`verify:quick` / `verify:full` 与 README/ROADMAP/QA 口径对齐（`batchA/closure-review.md:11-12`）。
  - **G-07** 已收口：`runtime materialize` 已真实落盘 workflow/acceptance model-role skeleton，文档/CLI/测试一致（`batchB/g07-review.md:2-6,13-18`; `batchB/g07-verify.md:1-4,17-33`）。
  - **G-09** 已收口：external swarm golden fixtures 已落地并被测试消费，文档也下调到真实最小 artifact 集（`batchB/g09-review.md:2-10,12-15`; `batchB/g09-verify.md:1-6,76-95`）。

- Blocker: **剩余高优先级 blocker gaps（按“产品/发布阻断性”排序）**建议保持为：
  1. **G-01 canonical resource filling active gap** — 仍是当前唯一被 QA/架构文档显式保留的 active completeness gap；`workflow verify` 通过并不等于业务闭环完成（`docs/qa/v4-full-usability-acceptance.md:51-73,246-257`; `docs/architecture/v4-canonical-resource-materialization-gap.md:15-25,95-105`）。
  2. **G-03 recall 权限 / redaction** — 这是明确的项目级权限硬约束：默认只读 own+shared，跨 profile 必须显式授权，输出必须带 denied/redacted counts（`docs/reviews/turn1_gaps.md:134-156`; `docs/architecture/novelfabric_v2backend_workspace_style_backend.md:701-708`）。
  3. **G-04 story systems 主题簇** — 仍存在“文档语义强于实现证据”的问题，尤其是 StorySwarm 上下文接线与 ReportAgent 专用语义；turn1 已明确建议把它拆成 StoryGraph/RAG、StorySwarm、ReportAgent 三个子项，其中 ReportAgent 子项更接近 P2（`docs/reviews/turn1_gaps.md:160-185`）。

- Note: **推荐的下一轮实施顺序**不建议直接按 turn1 原顺序“先做 G-01 再做 G-03/G-04”。更合适的顺序是：
  1. **先做 G-03**：因为 StorySwarm 每轮上下文要求 agent 读取自己的记忆、相关分层记忆与 StoryRAG 事实（`docs/architecture/story-swarm-runtime.md:63-74`）；若 recall 仍是广域召回，后续做 StorySwarm context integration 会把越权读取固化进主链路，容易返工。
  2. **再做 G-04，但只做最小高价值子切片：StorySwarm context integration（G-04a）**：按既有路线图，应先让 StoryRAG 服务 simulation 上下文，再做结构化轮次输出，再做一致性检查，最后才是 ReportAgent（`docs/architecture/story-swarm-runtime.md:213-221`; `docs/architecture/implementation-roadmap-story-systems.md:24-34`）。这意味着下一轮不应把 G-04 当成一个大包端到端做完，而应先补最短依赖链：**RAG/context-pack → swarm round input/output evidence**。
  3. **最后做 G-01 closeout pass**：G-01 本质上是验收/收口 umbrella，不是最适合率先落刀的首个代码切片。它要求 canonical cards/memory/timeline/simulation/writing 由 model-backed task 或 proposal/apply 路径实质填满，并补 acceptance report / Playwright / CLI completeness 证据（`docs/architecture/v4-canonical-resource-materialization-gap.md:26-44,46-76`; `docs/qa/v4-full-usability-acceptance.md:67-73,182-198`）。如果在 G-03/G-04a 之前就强行关 G-01，风险是只补到“文件被填了”，但权限与 swarm 语义仍不稳，收口证据会偏脆弱。

- Note: **每个剩余 gap 的最小实现 / 验证包**建议如下：
  - **G-03 最小包**
    - 实现：
      1. `memory recall` 服务层按 `workspace + actor + profile` 做 profile-aware auth；
      2. 默认 scope 固定为 own-and-shared；
      3. 跨 profile 读取要求显式 capability（如 `memory.read_profile:<id>`）或主 agent context pack；
      4. 输出显式带 `source_path`、`memory_layer`、`owner/profile`、`denied_count`、`redacted_count`，不能静默省略（`docs/architecture/novelfabric_v2backend_workspace_style_backend.md:701-708`; `docs/architecture/v4-cli-command-contract.md:234-240`）。
    - 验证：
      1. service 层 allow / deny / redacted 单测；
      2. CLI `memory recall` JSON 结构测试；
      3. 至少一条 StorySwarm/context-pack 相关测试证明被拒绝记忆不会混入上下文。
  - **G-04 最小包（建议拆两步）**
    - **G-04a / 下一轮应做**：StorySwarm context integration。
      1. `simulation context-pack` / `swarm task create` 明确注入：StoryRAG facts、当前 timeline/timepoint、session recent logs、角色卡/规则卡/世界观卡、own/authorized memory；
      2. 轮次输出带结构化 `evidence` 与 consistency checks；
      3. 证明读取的是“授权后的 recall + cited StoryRAG”，不是 generic task shell（`docs/architecture/story-swarm-runtime.md:63-113,117-166`; `docs/architecture/story-graph-rag.md:224-243`）。
      4. 验证：context-pack 内容断言 + swarm round artifact / workflow verify 断言 + deny leak 测试。
    - **G-04b / 可后置**：ReportAgent baseline。
      1. 至少对 `simulation report` 或 `consistency report` 给出专用 schema/markdown 结构；
      2. 报告必须带事实引用、因果链、source paths（`docs/architecture/story-swarm-runtime.md:170-189`; `docs/architecture/story-graph-rag.md:236-243`）。
      3. 验证：report artifact 生成/应用测试，且正文包含引用段。
  - **G-01 最小包**
    - 实现：
      1. 选一个真实 workflow 路径，把 `cards/rules/scenes/world`、`memory/global|chapters|agents`、`timeline/branches`、`simulation/turns|logs`、`writing/chapters` 通过 model-backed task 或 proposal/apply 产物实质填满；
      2. 每个资源都要有 citation、provenance、task/proposal 关联、audit；
      3. 不允许靠 deterministic projection 直接从 semantic import JSON 合成这些语义资源（`docs/architecture/v4-canonical-resource-materialization-gap.md:26-44,54-76,97-105`）。
    - 验证：
      1. CLI/workflow completeness checks 断言 canonical 目录被 substantive content 填满；
      2. `test:acceptance` 保持绿；
      3. 运行一次 `test:pi-acceptance`；
      4. 若涉及浏览器业务闭环，再跑 `test:e2e:workflow`；
      5. 生成一份 acceptance report，至少包含 workflow job id、pi session id、context-pack hashes、proposal/artifact 路径、audit JSONL、最终 report/chapter 文件（`docs/qa/v4-full-usability-acceptance.md:182-198,223-244`）。

- Note: **是否建议先做 G-01 还是 G-03/G-04？**
  - **不建议把 G-01 作为下一轮第一刀。**
  - **建议先做 G-03，再做 G-04 的 StorySwarm context integration 子切片，然后再做 G-01 收口。**
  - 理由：
    1. **G-01 是 umbrella closeout，不是最小独立代码切片。** 它要消费 model evidence、proposal/apply、canonical completeness、browser/CLI acceptance 多条证据链（`docs/qa/v4-full-usability-acceptance.md:53-73`）。
    2. **G-03 是 G-04 的安全前置条件。** 不先锁 recall 权限，StorySwarm 上下文一旦接入，就可能把越权记忆读取固化进主链路（`docs/architecture/story-swarm-runtime.md:65-73`; `docs/architecture/novelfabric_v2backend_workspace_style_backend.md:705-708`）。
    3. **G-04 里真正影响 G-01 收口速度的是 StorySwarm context integration，而不是先把 ReportAgent 做满。** 既有路线图本来也是 StoryRAG → Swarm context → structured output → consistency → ReportAgent（`docs/architecture/implementation-roadmap-story-systems.md:24-34`; `docs/architecture/story-swarm-runtime.md:213-221`）。
    4. 因此，**发布优先级仍然是 G-01 最高；但实施顺序应是 G-03 → G-04a → G-01 closeout**。这样最快达到“安全边界成立 + 上下文接线成立 + canonical completeness 证据可一次性补齐”的收口路径。

- Note: 本次 triage 仅基于给定收口证据与当前文档；**G-08 仍未见新的收口证据，但它不在本次高优先级 triage 焦点内，当前可继续视为次级文档/bridge 边界清晰化问题，而非下一轮主 blocker。**