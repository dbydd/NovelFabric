# Batch B / G-08 只读修复规划：metadata-only extensions 与 host-injected tools 边界澄清

## 目标
基于 `docs/reviews/turn1_gaps.md` 与当前仓库实现，给出 **最小一致性修复方案**，澄清：

1. 当前哪些文档/代码把 metadata-only 说成了已安装可执行扩展；
2. 最小一致性修复应改哪些文件；
3. 应优先改文档措辞，还是补实现；
4. 需要哪些验证与风险边界。

> 说明：仓库根目录未找到任务中提到的 `plan.md` / `progress.md`，本规划只能基于实际存在文件给出结论。证据见 `review_runs/r1-mainline-contract.md:5`。

---

## 一、当前事实基线

### A. runtime root 里物化的确实只是 metadata placeholder，不是可执行扩展

证据：

- `src/runtime/config.ts:138-187`
  - 三个默认 runtime extension 记录都显式写成：
    - `status: "metadata-only"`
    - `implementation: "placeholder-metadata-only"`
- `src/runtime/config.ts:306-322`
  - `runtime materialize` 只会把这些 metadata JSON 写入 runtime root。
- `src/runtime/config.ts:547-554`
  - `isRuntimeExtensionMetadataFile()` 校验的就是 `metadata-only` + `placeholder-metadata-only`。
- `test/runtime/config.test.ts:61-90`
  - 测试名称与断言也明确是 “placeholder extension metadata”。
- `src/commands/runtime.ts:83-85`
  - CLI 描述是 “Materialize ... extension metadata”。
- `src/commands/runtime.ts:107-123`
  - `runtime extensions list/validate` 描述的也是 metadata placeholder / metadata files。

### B. 真正运行时可用的是宿主注入 custom tools，不是从 runtime root 加载 extension package

证据：

- `src/agent-runtime/pi-adapter.ts:468-500`
  - 通过 `buildNovelFabricWebSafeCustomTools(...)` 构造 `customTools`；
  - `createAgentSession(...)` 里传入 `customTools`；
  - 同时设置 `noExtensions: true`，说明当前 SDK session **不加载 distributable extensions**。
- `src/agent-runtime/web-safe-tools.ts:36-90`
  - `WEB_SAFE_CUSTOM_TOOL_NAMES` 与 `WEB_SAFE_CUSTOM_TOOL_MANIFEST` 明确存在 6 个已实现 custom tools。
- `docs/architecture/archive/v4-web-safe-sdk-tools-foundation-archive.md:61-64,96-97`
  - 历史归档已明确写过：
    - “Only NovelFabric custom tools exposed via `customTools` option”
    - “implementation used custom tools rather than distributable extension packages”

结论：**当前真实模型已经是 “runtime root 物化策略/元数据 + 宿主侧注入 custom tools + 禁用 SDK extensions”**。

---

## 二、当前哪些文档/代码容易把 metadata-only 误读成“已安装可执行扩展”

下面只列“需要最小一致性修复”的高相关项。

### 1) `AGENTS.md`

- 位置：`AGENTS.md:67`
- 当前表述：
  - “使用 NovelFabric 自己约定的配置路径（默认 `~/.config/novelfabric/pi/`）、NovelFabric 安装/管理的 sandbox/permission/CLI-only-write extensions ...”
- 问题：
  - “安装/管理的 ... extensions” 在当前实现下会被自然理解为 **runtime root 内存在可执行 extension 包**；
  - 但代码事实是 metadata-only + host-injected custom tools。

### 2) `docs/architecture/v4-cli-workspace-harness-plan.md`

- 位置：`docs/architecture/v4-cli-workspace-harness-plan.md:102-115`
- 当前表述：
  - “Required runtime extensions”
  - “The wrapped runtime should support NovelFabric-provided pi extensions such as ...”
  - “These extensions call `novelfabric` CLI/shared services internally ...”
- 问题：
  - 这段把这些能力写成了 **runtime extensions**，且像是已加载的 extension 形态；
  - 与 `pi-adapter.ts` 中 `noExtensions: true` 的现实不一致。

### 3) `docs/architecture/v4-cli-workspace-harness-plan.zh.md`

- 位置：`docs/architecture/v4-cli-workspace-harness-plan.zh.md:101-114`
- 问题同上；中文版本同样把其写成 “必要 runtime extensions / NovelFabric-provided pi extensions”。

### 4) `docs/architecture/v4-mono-frontend-plan.md`

- 位置：`docs/architecture/v4-mono-frontend-plan.md:113-118`
- 当前表述：
  - “load NovelFabric-approved extensions such as sandbox/path guard, permission gate, and CLI-only write tools”
- 问题：
  - “load ... extensions” 明确暗示 Web runtime 会实际加载 extension 包；
  - 但当前 session 创建时 `noExtensions: true`。

### 5) `docs/architecture/v4-mono-frontend-plan.zh.md`

- 位置：`docs/architecture/v4-mono-frontend-plan.zh.md:113-118`
- 问题同上；中文写法“加载 ... extensions”也会误导。

### 6) `docs/architecture/v4-readme.md`

- 位置：`docs/architecture/v4-readme.md:19`
- 当前表述：
  - “under NovelFabric skills, CLI guardrails, runtime extensions, and Web-safe tool policies”
- 问题：
  - 单看这句不一定错误，但在没有补充“metadata + host injection”边界时，仍会让读者默认理解成“extensions 已作为可执行 runtime artifact 存在”。
- 优先级：
  - 次于上面 1-5；可选修。

### 7) 代码层面仍可能加深误解的点

这些不一定错，但会加深误读；建议最小改文案：

- `src/commands/runtime.ts:83-85`
  - “Materialize ... extension metadata” 已相对准确，但可进一步注明 `metadata-only`。
- `src/commands/runtime.ts:103-123`
  - `runtime extensions` 子命令名保留没问题，但描述最好注明“metadata placeholders only”。
- `docs/architecture/v4-cli-command-contract.md:33`
  - 已写 “extension metadata”，基本正确；如果做最小一致性补强，可加一小句解释“currently host-injected custom tools, not distributable extension packages”。

---

## 三、最小一致性修复应该改哪些文件

按“必须改 / 建议改 / 可选改”分层。

### 必须改

1. `AGENTS.md`
2. `docs/architecture/v4-cli-workspace-harness-plan.md`
3. `docs/architecture/v4-cli-workspace-harness-plan.zh.md`
4. `docs/architecture/v4-mono-frontend-plan.md`
5. `docs/architecture/v4-mono-frontend-plan.zh.md`

原因：这些文件当前直接把能力说成了“extensions”或“加载 extensions”，最容易把设计边界讲错。

### 建议改

6. `docs/architecture/v4-cli-command-contract.md`
7. `src/commands/runtime.ts`
8. `test/runtime/config.test.ts`

原因：
- command contract 是运行时契约索引，最好补一句当前实现边界；
- CLI 描述与测试名虽不算错误，但可帮助防止再次误读；
- 属于低风险、低成本的措辞对齐。

### 可选改

9. `docs/architecture/v4-readme.md`

原因：属于目录索引层，不改也不至于造成主误导；若改，可顺手统一口径。

---

## 四、每个文件的最小改动建议

### 1. `AGENTS.md`

把：

- “NovelFabric 安装/管理的 sandbox/permission/CLI-only-write extensions”

最小改成类似：

- “NovelFabric 安装/管理的 **runtime policy metadata 与宿主注入的** sandbox/permission gate/CLI-only-write custom tools（当前不是 runtime root 内可执行 extension 包）”

目标：
- 保留架构意图；
- 明确当前不是 distributable extension package 安装模型。

### 2. `docs/architecture/v4-cli-workspace-harness-plan.md`

建议把 `### Required runtime extensions` 改为更贴近现状的标题，例如：

- `### Runtime extension metadata and host-injected tools`

并把正文最小改成：

- runtime root 物化的是 NovelFabric-owned extension metadata / policy records；
- 当前 Web-safe session 真实可用工具由宿主通过 `customTools` 注入；
- 当前 SDK session 默认 `noExtensions: true`，未依赖 distributable extension packages；
- 后续若改为真实 extension package，需要新增 gap、实现、测试后再升级文档表述。

### 3. `docs/architecture/v4-cli-workspace-harness-plan.zh.md`

与英文版同改，建议标题改为：

- `### runtime extension 元数据与宿主注入工具`

正文同步说明：
- 当前物化的是 metadata；
- 当前可执行入口是 host-injected custom tools；
- 不是已安装扩展包。

### 4. `docs/architecture/v4-mono-frontend-plan.md`

把：

- “load NovelFabric-approved extensions ...”

最小改成类似：

- “use NovelFabric-approved runtime metadata/policy plus host-injected custom tools for sandbox/path guard, permission gate, and CLI-only write behavior”

重点是去掉 “load ... extensions” 这个会误导的动词。

### 5. `docs/architecture/v4-mono-frontend-plan.zh.md`

把：

- “加载 NovelFabric-approved extensions ...”

改成：

- “使用 NovelFabric-approved runtime metadata/policy 与宿主注入 custom tools ...”

### 6. `docs/architecture/v4-cli-command-contract.md`

最小补一句即可，位置建议在：
- `runtime` 行状态说明附近；或
- 第 7 节 runtime commands 下。

建议补充：

- 当前 `runtime materialize` 只物化 settings/policy/extension metadata；
- Web-safe tools 由宿主注入 custom tools，不代表 runtime root 已安装 distributable extensions。

### 7. `src/commands/runtime.ts`

仅文案微调，不改行为：

- `materialize` 描述补 `metadata-only`；
- `extensions list` 描述从 “metadata placeholders” 再明确为 “metadata-only placeholders, not executable extension packages”；
- `extensions validate` 描述改为验证 metadata records，而不是让读者联想到 executable extension installation。

### 8. `test/runtime/config.test.ts`

仅测试名/注释微调：

- 把 `materializes settings, Web-safe policy, and placeholder extension metadata`
  改成更明确的：
- `materializes settings, Web-safe policy, and metadata-only extension placeholders`

目的：让测试本身也成为口径证据。

### 9. `docs/architecture/v4-readme.md`（可选）

若修改，建议把：
- `runtime extensions`

补成：
- `runtime extension metadata plus host-injected Web-safe tools`

---

## 五、是改文档措辞更稳，还是补实现更合适？

## 结论：**本批次应优先改文档措辞，不应在 G-08 下直接补实现。**

理由如下：

### 1. 当前实现并非“缺了最后一小步”

要把 G-08 从“metadata + host injection”改成“真实可执行 extensions 已安装”，不是补一个字符串那么简单，至少要处理：

- pi SDK distributable extension package 的真实目录结构/加载契约；
- runtime root 物化时写入可执行 manifest/package；
- `DefaultResourceLoader` / session 创建时取消 `noExtensions: true` 并验证加载顺序；
- custom tools 与 extension tools 的权限/重名/优先级关系；
- Web-safe policy、审计、bridge 展示与测试全部重写一轮。

这显然不是“最小一致性修复”。

### 2. 当前宿主注入模型已经有实装与归档证据

证据链完整：
- `src/agent-runtime/pi-adapter.ts:468-500`
- `src/agent-runtime/web-safe-tools.ts:36-90`
- `docs/architecture/archive/v4-web-safe-sdk-tools-foundation-archive.md:61-64,96-97`

这说明当前路线不是“未实现”，而是“实现方式与部分文档口径不一致”。

### 3. 文档纠偏的风险更小、收益更直接

G-08 的核心是**边界澄清**，不是新增能力。只要文档明确：

- runtime root = metadata/policy
- executable tool surface = host-injected custom tools
- current SDK session = `noExtensions: true`

就能消除主要误解，同时不引入新的 runtime 不确定性。

### 4. 真要补实现，应作为单独新 gap，而不是混进 Batch B 文案修复

如果后续产品确实希望“runtime root 可安装真实 extension package”，应新开一个实现 gap，至少包含：

- 扩展包物化设计；
- SDK 加载契约验证；
- custom tools / extensions 双轨兼容策略；
- policy/audit/e2e/acceptance 新证据。

---

## 六、建议验证

这是只读修复规划，所以验证分为 **文案一致性验证** 与 **事实不变验证**。

### A. 文案一致性验证（必须）

在真正修改后，建议执行：

```bash
rg -n "load NovelFabric-approved extensions|NovelFabric-provided pi extensions|安装/管理的 .*extensions|加载 .*extensions|Required runtime extensions|必要 runtime extensions" AGENTS.md docs/architecture src/commands test/runtime
```

目标：
- 确认高风险误导措辞已替换；
- 剩余 `extensions` 一词只用于 metadata/历史归档/未来规划，并带限定语。

### B. 运行时事实验证（必须）

确保文档修完后仍与实现一致：

```bash
npm run test -- test/runtime/config.test.ts test/agent-runtime/pi-adapter.test.ts test/agent-runtime/web-safe-tools.test.ts test/commands/runtime.test.ts
```

目标：
- runtime materialize 仍只物化 metadata；
- pi adapter 仍使用 host-injected custom tools；
- CLI runtime 文案若有改动，对应用例通过。

### C. CLI 只读 spot-check（建议）

```bash
npx tsx src/cli.ts runtime materialize --actor main_agent --json
npx tsx src/cli.ts runtime extensions list --json
npx tsx src/cli.ts runtime config inspect --json
```

检查点：
- 输出文案是否明确 metadata-only；
- inspect/list 是否不会被误读成“已安装扩展包”。

### D. 全量门禁（若该批次最终落主线，建议）

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

若本次只是文档+小量 CLI/test 文案调整，这组命令已足够；不需要强行跑更重的 e2e，除非顺带改了 runtime UI 文案。

---

## 七、风险边界

### 低风险

- 仅改 `AGENTS.md`、架构文档、CLI 描述、测试名；
- 不改 runtime 行为；
- 不改变 `runtime materialize` 输出结构；
- 不改变 `createAgentSession` 的参数与工具注入方式。

这是本规划推荐的范围。

### 中风险

- 修改 `docs/architecture/v4-cli-command-contract.md` 时，如果把“implemented foundation”误写成“未实现”，会引入反向漂移；
- 需要保持表述精确：**不是没有 runtime 能力，而是能力在 host-injected custom tools，不在 materialized extension packages。**

### 高风险 / 不应纳入本批次

以下都不应混入 G-08 最小修复：

- 让 runtime root 真正安装可执行 pi SDK extensions；
- 改 `noExtensions: true` 为实际加载 extensions；
- 重构 custom tools -> extension tools；
- 重新设计 policy enforcement、tool manifest、审计事件。

这些都应单独立项。

---

## 八、最终建议（可直接给执行者）

1. **把 G-08 定义为“文档与轻量 CLI 文案对齐”问题，不定义为 runtime 能力缺失。**
2. **必须先改**：`AGENTS.md`、`docs/architecture/v4-cli-workspace-harness-plan.md`、`docs/architecture/v4-cli-workspace-harness-plan.zh.md`、`docs/architecture/v4-mono-frontend-plan.md`、`docs/architecture/v4-mono-frontend-plan.zh.md`。
3. **建议顺手改**：`docs/architecture/v4-cli-command-contract.md`、`src/commands/runtime.ts`、`test/runtime/config.test.ts`。
4. **不要在本批次补“真实 extension package 安装”实现**；那是另一个更大的 runtime gap。
5. 修改后的验收重点不是功能新增，而是：
   - 文档不再把 metadata-only 误说成可执行扩展；
   - CLI/runtime/test 口径一致；
   - 代码事实仍然是 `metadata + host-injected custom tools + noExtensions: true`。
