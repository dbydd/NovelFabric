# Batch B — G-09 external swarm golden fixtures / artifact 契约只读修复规划

## 结论摘要

基于 `docs/reviews/turn1_gaps.md`、`docs/architecture/external-swarm-api.md`、`docs/architecture/external-swarm-mcp.md`、`src/external-swarm/index.ts`、以及现有 `test/external-swarm` / `test/web` / `test/cli` 证据，G-09 的真实缺口只有两类：

1. **golden fixture 缺失**：仓库没有 external swarm 的共享 request/response golden 文件，和文档/QA/AGENTS 的“必须有 golden tests”要求不一致。
2. **artifact 契约文档高于当前实现**：文档声称会落 `memory/global/external/<id>/entries/*.md` 与 `simulation/logs/<session-id>.md`，但实现当前只保证 manifest/report/input_items/session/swarm_rounds/context/role_reasoning。

最小收口策略应为：**优先补 fixture/test，把冻结兼容面证据补齐；同时把 external swarm 文档里的最小 artifact 集下调到当前真实实现**。不建议先去补 memory/log 落盘，因为那会扩大 blast radius，并改变当前冻结面之外的持久化语义。

---

## 1) 缺哪些 request / response / MCP fixture

### 已有证据

- 文档要求 golden fixture：
  - `docs/architecture/external-swarm-api.md:169-176`
  - `docs/qa/v4-full-usability-acceptance.md:168-179`
  - `AGENTS.md:123-126`
  - `docs/architecture/v4-cli-workspace-harness-plan.md:338`
- 现有测试覆盖 HTTP / MCP / CLI shape，但都以内联 request/assertion 为主：
  - `test/external-swarm/index.test.ts:37-120`
  - `test/web/bridge-plugin.test.ts:57-279`
  - `test/cli/external-swarm.test.ts:55-137`
- `fixtures/` 下当前只有：
  - `fixtures/acceptance/test_novel.txt`
  - `fixtures/workspaces/valid-basic`
- `docs/examples/external-swarm-inference.request.json` 只是示例，不是 test fixture，也没有对应 response / MCP golden：`docs/examples/external-swarm-inference.request.json:1-40`

### 明确缺失的 fixture

建议最小新增一组共享 fixture，覆盖同一个 Hermes / TraderAlice 风格场景：

1. **HTTP request golden**
   - 建议文件：`fixtures/external-swarm/hermes-market-impact.request.json`
   - 目的：作为 REST POST、CLI infer、MCP infer 共用输入
   - 依据：文档明确要求 “golden JSON fixture for a Hermes/TraderAlice-style request and response”（`docs/architecture/external-swarm-api.md:171-174`）

2. **HTTP response golden**
   - 建议文件：`fixtures/external-swarm/hermes-market-impact.response.json`
   - 目的：固定 `ExternalSwarmInferenceResponse` 的字段名、嵌套结构、artifact_paths 键集合、`context_requirements`、`role_reasoning` 形状
   - 不建议固化完整动态值（如 inference_id hash），应使用稳定 fixture 输入生成后，通过测试做“golden shape + selected value”比对

3. **MCP infer result golden**
   - 建议文件：`fixtures/external-swarm/hermes-market-impact.mcp-infer.json`
   - 目的：固定 `tools/call external_swarm_infer` 的 `content[0].text` + `structuredContent` 双层结构
   - 依据：`docs/architecture/external-swarm-mcp.md:53-67`

4. **MCP require-context result golden**
   - 建议文件：`fixtures/external-swarm/hermes-market-impact.require-context.json`
   - 目的：固定 `external_swarm_require_context` 的 `structuredContent` 形状，尤其 `requirements[]`、`missing_required_keys[]`、`is_ready`
   - 当前已有实现要求但无外部 fixture：`src/external-swarm/index.ts:378-435`

5. **可选：MCP tools/list golden（建议补）**
   - 建议文件：`fixtures/external-swarm/mcp-tools-list.json`
   - 目的：冻结三工具名及 infer 输入 schema 中包含 `context`
   - 依据：`docs/architecture/external-swarm-mcp.md:55-67`，现有测试只做内联断言：`test/web/bridge-plugin.test.ts:177-197`

### 当前不必新增的 fixture

- **GET response 单独 fixture**：可直接复用 `*.response.json`，因为文档要求 GET 返回同 shape：`docs/architecture/external-swarm-api.md:122-124`
- **CLI envelope golden**：不是 G-09 核心。CLI 只是 wrapper，冻结面核心仍是 REST/MCP shape。CLI 测试可消费 request fixture，但不必先引入单独 golden 输出文件。

---

## 2) 当前 artifact 集与文档差异，最小怎么收口

### 当前实现真实最小 artifact 集

`createOrGetExternalSwarmInference()` 当前实际写入：

- input items：`projects/<slug>/external/items/<inference-id>/*.md`
  - `src/external-swarm/index.ts:171-178,524-550,802-804`
- context：`projects/<slug>/external/context/<inference-id>.md`
  - `src/external-swarm/index.ts:179-185,814-816`
- role reasoning：`projects/<slug>/external/role-reasoning/<inference-id>/*.md`
  - `src/external-swarm/index.ts:186-195,553-588,818-820`
- swarm rounds：`projects/<slug>/simulation/swarm/<session-id>/round-0001.json`
  - `src/external-swarm/index.ts:197-205,590-623,826-828`
- session：`projects/<slug>/simulation/sessions/<session-id>.json`
  - `src/external-swarm/index.ts:206-222,822-824`
- report：`projects/<slug>/external/reports/<inference-id>.md`
  - `src/external-swarm/index.ts:223-231,810-812`
- project manifest：`projects/<slug>/external/inferences/<inference-id>.json`
  - `src/external-swarm/index.ts:233-266,806-808`
- global manifest：`external/inferences/<inference-id>.json`
  - `src/external-swarm/index.ts:267-273,830-831`

同时，`validateExternalSwarmInference()` 只验证这些 artifact path 是否存在：`src/external-swarm/index.ts:300-335,642-651`

### 文档高估部分

`docs/architecture/external-swarm-api.md:126-145` 当前额外承诺了：

- `memory/global/external/<inference-id>/entries/*.md`
- `simulation/logs/<session-id>.md`

但实现中没有对应写入逻辑，`artifact_paths` 结构里也没有这两类路径：
- response shape 定义：`src/external-swarm/index.ts:73-95`
- response 组装：`src/external-swarm/index.ts:233-254`

### 最小收口建议

**优先下调文档，不补实现。**

原因：

1. frozen compatibility contract 当前真正暴露给外部的是 response fields / artifact_paths / idempotency / MCP `structuredContent`，而不是额外未暴露的 memory/log 文件。
2. 现在补 memory/log 会引入新持久化写路径与新验证逻辑，改变 shared workspace audit 面，超出“最小修复规划”范围。
3. `review_runs/r2-story-systems.md:13-14` 已明确指出该漂移，本轮最小目标是“文档与当前实现一致”。

### 推荐文档收口方式

把 `docs/architecture/external-swarm-api.md` 的 artifact layout 从：

- “NovelFabric creates/reuses project slug ... and stores artifacts like”

收口成：

- “Current deterministic compatibility wrapper stores at least the following artifacts”

并删除或改成 future/additive note：

- `memory/global/external/<inference-id>/entries/*.md`
- `simulation/logs/<session-id>.md`

同时补一句：

- 如未来增加 memory/log materialization，必须采用 additive paths，不改变现有 `artifact_paths` 语义。

这样是最小差异、最小风险收口。

---

## 3) 应优先补 fixture/test 还是文档下调

## 优先级判断

### 第一优先：补 fixture/test

原因：

1. 项目级硬约束已经把 golden fixture / HTTP / MCP 单测写成冻结兼容要求：`AGENTS.md:123-126`
2. active harness plan 也把 external swarm regression gate 定义为 “REST/MCP golden tests + shared service idempotency tests”：`docs/architecture/v4-cli-workspace-harness-plan.md:334-341`
3. 当前 archive contract test 只检查 archive 文本和 bridge test 中的字符串存在，不会因为 fixture 缺失而失败：`test/acceptance/v4-full-usability.contract.test.ts:77-86`
4. 现有 HTTP/MCP 测试虽然不少，但没有共享 golden，冻结面更容易在字段层面漂移：`docs/reviews/turn1_gaps.md:275-294`

### 第二优先：文档下调

原因：

- 文档高估实现也是明确 gap，但它不如 golden fixture 缺失更危险；前者影响陈述准确性，后者直接影响冻结 contract 的回归强度。

### 不建议本轮优先补 memory/log 实现

原因：

- 不属于最小 blast radius 修复。
- 目前 response shape 不包含这些 path，补实现后仍需决定是否扩展 `artifact_paths`；这会触碰冻结面，风险更大。
- 当前 external swarm 明确是 “deterministic compatibility wrapper”，不是完整 story runtime materialization：
  - `src/external-swarm/index.ts:217,612,771`

### 建议顺序

1. 增加共享 external swarm fixture 目录与文件
2. 让 shared service / REST / MCP 测试消费这些 fixture
3. 增加 acceptance/contract test 对 fixture existence 的硬校验
4. 下调 `external-swarm-api.md` 的 artifact 文档到当前真实最小集
5. 仅在后续单独开 gap 时，再考虑 additive 的 memory/log materialization

---

## 4) 精确待改文件与最小改动

以下为**建议修改**，本次不动文件。

### A. 新增 fixture 文件

1. `fixtures/external-swarm/hermes-market-impact.request.json`
   - 从现有 `test/web/bridge-plugin.test.ts` 的 `externalSwarmRequest()` 抽成共享 fixture
   - 要点：使用 `market-impact`、Hermes/TraderAlice 风格问题、包含 `context`

2. `fixtures/external-swarm/hermes-market-impact.response.json`
   - 存放 frozen response shape 的 golden 样板
   - 最小要求：字段集合、嵌套对象结构、artifact_paths 键名、`context_requirements` / `role_reasoning` 结构
   - 若动态值无法完全固定，可存“expected shape exemplar”，测试中做部分规范化后比对

3. `fixtures/external-swarm/hermes-market-impact.mcp-infer.json`
   - 存 `tools/call external_swarm_infer` 的 golden wrapper
   - 至少包含 `content[0].text` 和 `structuredContent`

4. `fixtures/external-swarm/hermes-market-impact.require-context.json`
   - 用无/缺少 context 的输入生成，冻结 `external_swarm_require_context` 结果结构

5. `fixtures/external-swarm/mcp-tools-list.json`（建议）
   - 冻结三工具清单和 infer schema 中 `context` 字段存在

### B. 推荐修改测试文件

1. `test/external-swarm/index.test.ts`
   - 把 `fixtureRequest()` 改为读取 `fixtures/external-swarm/*.request.json`
   - 新增 serializer/golden shape 对比：response 与 `*.response.json`
   - 保留 idempotency 测试不变

2. `test/web/bridge-plugin.test.ts`
   - `POST`/`GET`/`tools/call` 改为消费共享 request fixture
   - `tools/call external_swarm_infer` 与 `external_swarm_require_context` 增加对 MCP golden 的比对
   - `tools/list` 增加对 `mcp-tools-list.json` 的比对或最小结构比对

3. `test/cli/external-swarm.test.ts`
   - request 来源改为共享 request fixture
   - 继续验证 CLI envelope，但不必把 CLI envelope 本身提升为 golden contract

4. `test/acceptance/v4-full-usability.contract.test.ts`
   - 在 fixture requirements 测试里新增 existence checks：
     - `fixtures/external-swarm/hermes-market-impact.request.json`
     - `fixtures/external-swarm/hermes-market-impact.response.json`
     - 至少一个 MCP golden
   - 这样 acceptance contract 才能真正兜住 external swarm fixture 漂移

### C. 推荐修改文档文件

1. `docs/architecture/external-swarm-api.md`
   - 调整 Text artifact layout，删除/降级：
     - `memory/global/external/<inference-id>/entries/*.md`
     - `simulation/logs/<session-id>.md`
   - 改为当前真实最小 artifact 集
   - 保留 future additive note

2. `docs/architecture/archive/v4-external-swarm-adapters-archive.md`
   - 把 “keep the REST/MCP golden tests green” 从纯陈述补成带具体 fixture 文件名/代表性测试文件的归档说明
   - 不是必须，但有助 reviewer/verifier 对齐

3. `docs/qa/v4-full-usability-acceptance.md`
   - 若新增 fixture 名称，与 4. Fixture Requirements 保持一致
   - 当前文档已要求 external swarm golden request/response fixtures：`docs/qa/v4-full-usability-acceptance.md:168-179`
   - 因此这里多半只需补具体路径，不需要改标准

### D. 可选同步文件

4. `docs/examples/external-swarm-inference.request.json`
   - 可保留为 example，不建议充当 golden fixture
   - 若担心内容漂移，可在文档注明 example ≠ test fixture

---

## 5) 最小测试设计建议

### shared service / serializer

目标：冻结 `ExternalSwarmInferenceResponse` 结构本身

- 输入：共享 `hermes-market-impact.request.json`
- 输出：对 response 做“动态字段规范化”后，与 `hermes-market-impact.response.json` 比较
- 动态字段建议规范化项：
  - `inference_id`
  - `session_id`
  - `artifact_paths.*` 中带 inference id 的具体文件名
  - `role_reasoning[*].output_path`
- 不应规范化的项：
  - 顶层字段名
  - `artifact_paths` 子键集合
  - `context_requirements` 键集合
  - `role_reasoning[*].role/model/status/summary` 结构

### HTTP

目标：冻结 REST POST/GET 输出字段名与 artifact_paths 语义

- `POST /api/external/swarm-inferences`：用共享 request fixture 比对 response golden shape
- `GET /api/external/swarm-inferences/{id}`：返回应与 POST 的 persisted response 一致

### MCP

目标：冻结 `structuredContent` parity + wrapper shape

- `tools/list`：三工具名固定；infer schema 必须包含 `context`
- `external_swarm_infer`：`structuredContent` 与 HTTP response 同 shape；`content[0].text` 为其 JSON 文本镜像
- `external_swarm_require_context`：对 under-specified request 返回固定的 requirements shape
- `external_swarm_get`：返回 persisted inference，与 infer 的 `structuredContent` 对齐

---

## 6) 需要哪些验证命令

### 代码/类型/格式门禁

```bash
npm run typecheck
npm run lint
npm run build
npm run format:check
```

依据：`package.json` scripts 已提供这些门禁。

### external swarm 相关核心测试

建议优先执行：

```bash
npm test -- --run test/external-swarm/index.test.ts test/cli/external-swarm.test.ts test/web/bridge-plugin.test.ts test/acceptance/v4-full-usability.contract.test.ts
```

理由：
- shared service：`test/external-swarm/index.test.ts`
- CLI wrapper：`test/cli/external-swarm.test.ts`
- REST/MCP bridge：`test/web/bridge-plugin.test.ts`
- acceptance contract fixture existence：`test/acceptance/v4-full-usability.contract.test.ts`

### 仓库标准合同/验收命令

按项目标准，最终至少应补跑：

```bash
npm test
npm run test:contracts
npm run test:acceptance
```

若 external swarm 只影响 contract/test surface，通常不必额外跑 e2e；但若 contract test 改动影响 QA 基线，仍建议保留：

```bash
npm run verify:quick
```

### 说明

`review_runs/r2-story-systems.md:5,25` 记录本环境曾因 `vitest: command not found` 无法执行，因此本轮规划只能给出**应跑命令**，不能声称已验证通过。

---

## 7) 风险边界

### 低风险、应立即做

1. **新增 fixture 文件**
   - 纯测试资产，blast radius 最小
2. **测试改为共享 fixture**
   - 收口漂移，提升冻结面稳定性
3. **acceptance contract 增加 fixture existence 断言**
   - 能防止下次再出现“文档要求有 fixture、仓库实际没有”的回归
4. **文档下调 artifact layout 到当前真实实现**
   - 不改 runtime 语义，不改 response shape

### 中风险、暂不建议混入本修复

1. **补 `memory/global/external/...` 落盘**
2. **补 `simulation/logs/<session-id>.md` 落盘**
3. **把新路径加入 `artifact_paths` response**

原因：
- 会扩大 external swarm 的持久化行为；
- 若把路径加入 response，将触碰 frozen compatibility shape；
- 若只落盘不暴露，又需要额外决定 validate/contract 是否纳入，复杂度明显增加。

### 明确不要做的事

1. 不要把 `docs/examples/external-swarm-inference.request.json` 直接当成唯一 golden
   - 它是示例，不是测试契约；内容更偏文档说明，不是 Hermes/TraderAlice 风格冻结基线
2. 不要把 CLI envelope 当成 external swarm 冻结主契约
   - 冻结主契约是 REST/MCP shape，不是 NovelFabric CLI 包装层
3. 不要为补 golden 而改动现有 response 字段
   - G-09 是补证据与收口文档，不是重设计外部接口

---

## 8) 建议执行顺序（最小改动版）

1. 新增 `fixtures/external-swarm/` 下 request/response/MCP goldens
2. 修改 `test/external-swarm/index.test.ts` 使用共享 fixture，并补 serializer/golden shape 对比
3. 修改 `test/web/bridge-plugin.test.ts` 使用共享 fixture，并补 MCP golden parity 对比
4. 修改 `test/cli/external-swarm.test.ts` 读取共享 request fixture
5. 修改 `test/acceptance/v4-full-usability.contract.test.ts`，把 external swarm fixture existence 纳入 contract
6. 修改 `docs/architecture/external-swarm-api.md`，将 artifact layout 下调到当前真实最小集
7. 跑：
   - `npm run typecheck`
   - `npm run lint`
   - `npm test -- --run test/external-swarm/index.test.ts test/cli/external-swarm.test.ts test/web/bridge-plugin.test.ts test/acceptance/v4-full-usability.contract.test.ts`
   - `npm run test:contracts`
   - `npm run test:acceptance`
   - `npm run build`
   - `npm run format:check`

---

## 9) 本次只读审查中的额外事实

- 用户要求读取的 `plan.md` 与 `progress.md` 在仓库根目录不存在；这点也被已有 review 记录证实：`review_runs/r1-mainline-contract.md:5`, `review_runs/r2-story-systems.md:23-25`
- 因此本规划只能基于指定的 `docs/reviews/turn1_gaps.md` 与当前仓库现状给出，不包含缺失 plan/progress 的额外上下文。

---

## 最终建议

**G-09 应按“先补 golden fixture/test，后下调 artifact 文档，不扩实现”处理。**

这是与当前仓库差异最小、对冻结兼容面保护最强、且最符合项目级约束（golden fixture / HTTP / MCP 单测必须存在）的收口方案。