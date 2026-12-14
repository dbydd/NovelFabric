# NovelFabric V4 CLI 工作区 Harness 规划

> 当前 V4 架构主线。本文档是早期 fullstack / 自研 provider workflow 草案的合并替代版本。

## 1. 修正后的定位

NovelFabric V4 是 **CLI-first 的文本工作区 harness**，同时 mono app 需要内嵌一个 **pi agent SDK runtime wrapper**。

它不是 NovelFabric 自己实现的 OpenAI/Anthropic/provider backend。但 Web 端面向非技术用户，必须能在不暴露 bash 等危险能力的情况下运行 LLM-backed 任务。因此 mono app 应包装 pi agent SDK，并使用 NovelFabric 自己约定的配置路径、runtime extension metadata、宿主注入 custom tools、工具策略、工作区护栏和审计。

```text
Web user / CLI user
  → NovelFabric mono app / novelfabric CLI
  → NovelFabric pi SDK runtime wrapper
  → NovelFabric skills / AGENTS / soul / capability 文本约束
  → novelfabric CLI commands and custom pi tools
  → shared TypeScript workspace services
  → workspace files + audit
```

NovelFabric 负责 workspace boundary：layout、CLI contract、context pack、validation、protected writes、audit、derived indexes、reports、artifact manifests，以及安全的 pi runtime envelope。开放式语义工作由 pi agent SDK / Hermes 在 NovelFabric skills 与 capabilities 约束下执行。

## 2. 当前配套文档

| 文档                                                      | 用途                                                                                          |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `v4-cli-command-contract.md`                              | 详细 CLI 命令面、JSON envelope、error codes、capability 名称、runtime commands、bridge 映射。 |
| `v4-mono-frontend-plan.md` / `.zh.md`                     | 当前 Web shell 与 bridge 集成规则。                                                           |
| `../research/frontend-reference-study.md`                 | UI 与参考项目经验整理。                                                                       |
| 根目录 `AGENTS.md` 与 `archive/v4-mono-staging-agents.md` | 当前项目约束，以及在需要历史语境时参考的 staging 约束归档。                                   |

早期提出 NovelFabric 自有 provider registry / general LLM backend 的文档已经移除或合并。不要把 `src/llm/provider.ts` 或 NovelFabric 自有 model/provider stack 重新引入为 V4 主线。

## 3. 不可违背的原则

1. **CLI before Web** — 所有重要操作都必须先有 `novelfabric` CLI 形态，再暴露成 Web 控件。
2. **Mono app wraps pi SDK** — Web 用户不应直接配置或操作 raw pi/bash；mono app 提供受控 pi SDK runtime，使用 NovelFabric config、metadata-only runtime extension records、宿主注入 custom tools、tool allowlists 与 audit。
3. **NovelFabric config owns the wrapped runtime** — mono app 必须把 NovelFabric session 的 pi runtime state/config 重定向到 `XDG_CONFIG_HOME/novelfabric` 或 `$HOME/.config/novelfabric`，不能静默依赖用户常规 global pi 环境。
4. **No raw dangerous tools for nontechnical Web users** — Web 发起的 agent session 默认不得暴露 unrestricted `bash`、raw `write`、raw `edit`、任意网络或任意路径访问；使用 NovelFabric custom tools 或 metadata-backed policy records 调用 CLI primitives。
5. **Files are truth** — Markdown / JSON / JSONL / TOML 工作区文件是事实源；graph、RAG index、report、job state 是可审计或可重建产物。
6. **One write path** — 持久写入走 shared workspace services，包含 safe path、capability、protected path、conflict、atomic write、audit。
7. **Skills before code branches** — 能表达为 agent instruction、skill、role profile、soul、capability rule 的行为，优先做成文本约束。
8. **Proposal before apply** — agent 输出先成为 proposal 或 task artifact；CLI validator 决定是否 apply 到 canonical files。
9. **Derived indexes only** — StoryGraph / StoryRAG 产物必须能从 workspace 源文件重建。
10. **No fixture branches** — 不允许为 `test_novel.txt` 或任何验收 fixture 写特判。
11. **Frozen external swarm compatibility** — 保持 existing REST/MCP shape 兼容；新增能力 additive 或 versioned。
12. **Browser acceptance uses controls only** — Playwright 只能点击 UI 与检查可见产物，不能用 browser console 或 direct API 绕过 UI。

## 4. NovelFabric pi Runtime Envelope

Mono app 可以且应该运行 LLM-backed tasks，但必须在以下 envelope 内：

```text
NovelFabric runtime config root
  → bundled/approved pi settings
  → NovelFabric runtime extension metadata / policy records
  → host-injected sandbox / permission gate / CLI-only write custom tools
  → pi AgentSession
  → task package + skills
  → validated proposals
  → CLI apply
```

### 配置路径

使用 NovelFabric-owned config roots：

```text
$XDG_CONFIG_HOME/novelfabric/pi/
$XDG_CONFIG_HOME/novelfabric/pi/settings.json
$XDG_CONFIG_HOME/novelfabric/pi/extensions/
$XDG_CONFIG_HOME/novelfabric/pi/skills/
$XDG_CONFIG_HOME/novelfabric/pi/prompts/
```

如果没有 `XDG_CONFIG_HOME`，则使用：

```text
$HOME/.config/novelfabric/pi/
```

workspace-local overlay 可放在：

```text
<workspace>/.novelfabric/pi/
<workspace>/.pi/skills/
<workspace>/.pi/prompts/
```

wrapped runtime 只有在用户显式 opt-in 或执行 documented import/migration 时，才可以读取用户 global pi auth/model 配置。NovelFabric-specific runtime metadata、host-injected tool policy 与 permissions 应来自 NovelFabric config，而不是用户常规 pi agent setup。

### 模型角色

NovelFabric runtime settings 需要有意区分 workflow 模型与验收模型：

- `modelDefaults` / `novelFabricWorkflowModel` 应指向 `generic-writer`。这个模型驱动真实 NovelFabric LLM 工作流阶段，例如语义导入、写作、角色推理与报告任务。
- `testModelDefaults` / `novelFabricTestModel` 应指向 `flash-vibe`。这个模型仅用于测试/验收 agent，用来证明 workflow 数据确实被 LLM agent 处理过。

不要把 `flash-vibe` 用作默认产品 workflow 模型。硬 pi 测试在这些模型设置或凭据缺失时不得 skip；缺少 runtime 配置就是失败状态。

### runtime extension 元数据与宿主注入工具

wrapped runtime 当前物化的是 NovelFabric-owned runtime extension metadata / policy records，覆盖能力例如：

- sandbox / path guard；
- permission gate；
- `novelfabric_read_file`；
- `novelfabric_write_file`；
- `novelfabric_context_pack`；
- `novelfabric_validate`；
- `novelfabric_apply_proposal`；
- `novelfabric_report`。

这些 runtime root 记录是 metadata-only placeholders，不是已安装的可执行 extension packages。当前 Web-safe tool surface 由宿主 runtime 通过 NovelFabric custom tools 注入；SDK AgentSession 使用 `noExtensions: true`，不依赖 distributable extension packages。这些宿主注入工具内部调用 `novelfabric` CLI/shared services，不做 ad hoc filesystem writes。

### Tool policy

Web 发起的 session：

- 默认 deny raw `bash`、raw `write`、raw `edit`；
- 只允许 workspace scope 内的 read/search tools；
- mutation 通过 NovelFabric custom tools 或 CLI commands；
- 每个 task 绑定 actor/capability；
- 记录 session id、task id、allowed tools、runtime metadata/tool policy profile、artifacts、audit paths。

CLI power user 可以自行使用外部 pi/Hermes agent；但任何 durable NovelFabric project mutation 若要被视为有效 workspace state，仍必须经过 NovelFabric CLI primitives。

## 5. 参考项目经验合并

### OpenAlice

吸收：workspace 作为能力边界、template materialization、context injection、外部 agent runtime / pi adapter、skills 作为 runtime contract、inbox/artifact pushback。

避免：把 NovelFabric 变成通用 PTY/session manager；复制 AGPL 代码或交易系统概念。

### autogal / RPG-Harness

吸收：project is a folder、CLI primary runtime、`peek` / `step` / `test` headless loops、session state + JSONL trace、one deterministic write path、fixture-driven acceptance。

避免复制游戏 DSL 或 GalGame 专用机制。

### Auto-PPT

吸收：one durable artifact per file、manifest 管理 order/visibility/status、`SKILL.md` 作为 harness contract、content loop 与 visual/browser loop 分离、headless CLI 作为语义真相源。

避免把 PPT/React 实现模式带入小说工作区核心。

## 6. 目标 Workspace 模型

目标 layout：

```text
project.md
project.json
AGENTS.md
.novelfabric/
  capabilities.toml
  manifests/
  tasks/
  proposals/
  audit/
  pi/
agents/<agent-id>/
  profile.json
  soul.md
  memory.md
  skills/*.md
imports/source/
imports/normalized/
imports/chunks/
cards/characters/
cards/scenes/
cards/world/
cards/rules/
knowledge/
memory/
simulation/
reports/
writing/chapters/
timeline/
```

这是目标契约；实现应按命令逐步增长，并先补 validator 与 fixture，再依赖 Web UI。

## 7. 目标 CLI 家族

详细命令面见 `v4-cli-command-contract.md`。高层分组：

```text
workspace / project
files
runtime / pi SDK
agents / skills
agent task
import / semantic extraction
cards / memory
knowledge / recall / context-pack
simulation / swarm
report / writing
workflow wrapper
external-swarm compatibility
```

关键规则：Web bridge route 是这些命令/服务的 adapter，不是第二套业务 runtime。

## 8. 继续扩面前的测试闸门

当前命令面已经足够宽，下一阶段必须测试先行。不要在现有命令族缺少诚实验收覆盖时继续扩命令。

必需闸门：

- 每个 shared workspace primitive 有 service tests；
- 每个 command family 有 CLI tests，覆盖 JSON envelope 与失败行为；
- workflow state tests 必须区分 deterministic harness completion 与 pi-backed semantic completion；
- runtime policy tests 必须证明 NovelFabric-owned pi config root 与 Web-safe tool denial；
- acceptance contract tests 必须证明已归档完成项，或在新增 gap 时明确列出 pending contract；
- Web surface 必须用 Playwright 通过可见控件测试，不使用 console 或 direct API 绕过。

当前 QA 契约是 `../qa/v4-full-usability-acceptance.md`。确定性 CLI 测试通过只能称为 harness-complete；只有同时具备 pi runtime evidence 与 browser/control evidence，才能称为 business-complete。

## 9. pi Agent SDK Task Model

推荐 task package：

```text
.novelfabric/tasks/<task-id>/
  task.md
  input.json
  context-pack.json
  allowed-commands.md
  output.schema.json
  result.json
  events.jsonl
```

执行流：

```text
novelfabric context-pack / task create
  → NovelFabric pi SDK runtime wrapper
  → pi AgentSession with NovelFabric config/metadata/skills plus host-injected custom tools
  → agent reads allowed workspace context
  → agent outputs structured proposal/result
  → novelfabric validate
  → novelfabric domain apply / files write
  → audit + artifact manifest refresh
```

## 10. Skill / Agent 文本资产

推荐 skill families：

```text
novelfabric-import-book
novelfabric-card-extraction
novelfabric-character-turn
novelfabric-kp-adjudicate
novelfabric-world-update
novelfabric-project-audit
novelfabric-storyswarm-round
novelfabric-report-agent
novelfabric-author-draft
novelfabric-review-check
novelfabric-timeline-branch-proposal
```

每个 skill 必须定义：触发条件与输入、允许 CLI/custom tools、可读范围、proposal/apply 路径、输出 schema、citation/evidence、成功前 validation、禁止 shortcut。

## 11. Active Gap Plan And Test-First Gate

已完成的 pi-backed semantic evidence loop、domain artifact materialization、opt-in SDK AgentSession execution、Web-safe SDK tools、Web-safe mutation tools、structured event stream、async/SSE bridge、browser runtime task UI、Web workflow orchestration + Playwright UI-only acceptance、semantic import/materialization、external swarm REST/MCP adapters、domain-specific capabilities 均已归档到 `archive/` 下对应文档。

不要在 active plan 中继续堆叠或重复争论已归档 gap。上一轮 next-iteration ledger 已关闭：Web workflow orchestration、semantic import/materialization、external swarm REST/MCP adapters、domain-specific capabilities 都已达到当时定义的测试标准。

### 11.1 当前活跃 Gap Ledger

当前没有来自上一轮 ledger 的未完成 gap。但 2026-06-08 的 `test_novel.txt` 真实路径跑完后，已产生一个新的 business-completeness gap：workflow spine 与 pi-backed domain artifacts 跑通了，但 canonical project resources 没有完整落盘。任何新工作必须先新增 fresh gap entry，再进入实现，包括：

- 影响的 CLI/Web/runtime family；
- 预期 workspace artifacts 与 audit/evidence paths；
- 验证内容有效性的 acceptance tests，而不是只检查文件存在；
- reviewer/verifier 用来判断能否归档的标准。

## 12. 新增活跃 Gap：Canonical Project Resource Materialization

在 `test_novel.txt` 真实路径测试后新增以下活跃 gap：

- **Gap 名称：** Canonical project resource materialization and validation
- **可观测失败：** workflow 15/15 完成，并产出了 semantic import、card proposal、knowledge indexes、swarm/report/writing artifacts，但 canonical workspace 目录不完整：`cards/rules`、`cards/scenes`、`cards/world` 为空；`memory/**`、`timeline/branches`、`simulation/turns`、`simulation/logs`、`writing/chapters` 为空或不完整；仅生成了一张使用通用 role title 的 character card（`aria Source Card`），而非以 protagonist-backed extracted character 内容为主。
- **关闭前必须完成的验收测试：**
  1. 真实路径测试证明拆书后会产出 `cards/characters`、`cards/rules`、`cards/scenes`、`cards/world`，且内容是 substantive、source-cited 的；
  2. semantic `cardSeeds` 会映射到 canonical card kinds，而不是坍缩成单一 character card；
  3. memory artifacts 至少在 global/chapter/agent 中有一路被 materialize，并带 source anchors；
  4. timeline artifacts 从 extracted events/chapters materialize；
  5. 已完成 simulation 工作会留下 simulation turns/logs evidence；
  6. writing 路径证明 draft → review/audit → canonical chapter apply，而不只是 `writing/drafts`；
  7. `workflow verify` 在 semantic evidence 指示应存在 canonical resource 时，能拒绝缺失该类别资源；
  8. Playwright 与 CLI acceptance 检查 workspace completeness，而不只是 job/task completion。
- **reviewer/verifier 归档标准：** 只有在真实路径跑完后 canonical resource directories 带有 content-quality evidence，且上述 acceptance tests 全部保持绿色，才可关闭此 gap。

### 11.2 已归档工作的回归门槛

已归档 gap 只有在以下回归门槛保持绿色时才继续算完成：

- Web workflow orchestration 必须持续通过 Playwright UI-only workflow tests，使用 50000+ ports，无 console/API shortcut。
- Semantic import 必须持续通过 source-grounded semantic import service、CLI、workflow、browser workflow tests。
- External swarm REST/MCP compatibility 必须持续通过 REST/MCP golden tests 与 shared service idempotency tests。
- Domain-specific capabilities 必须持续通过 cards、memory、swarm、report、writing 的 success/denial/audit tests。
- `workflow verify` 必须继续要求 pi-task stages 同时具备 validated pi task evidence 与对应 domain artifact evidence。
- `npm run test:pi-acceptance` 仍是硬内容门槛，NovelFabric pi config 或 LLM 凭据不可用时必须失败，不能 skip。

## 12. 实施阶段

1. **CLI Contract And Test Freeze** — 保持命令契约最新；稳定现有 config/workspace/files/web 命令；新增或修改命令必须同步 service tests、CLI tests 与 QA contract 状态；确定性壳只能称为 harness 进展，不能称为 semantic business success。
2. **Runtime Config / Extension Envelope** — 添加 `runtime doctor/config/materialize`，物化 NovelFabric-owned pi settings、metadata-only runtime extension records、skills/prompts，定义 Web-safe tool policy 与宿主注入 custom tools。
3. **Agent / Skill Materialization** — 物化默认 agents/skills，添加 agents/skills inspect/validate，扩展 capability 模板。
4. **Import / Semantic Extraction CLI** — inbox、normalize、chunk、context-pack、validate；semantic extraction 由 pi skill 输出并由 CLI / downstream domain apply 消费。
5. **Proposal / Apply Model** — cards、memory、simulation、reports、chapters 统一 proposal → validate → apply。
6. **StoryGraph / StoryRAG CLI** — 从源文件重建 `knowledge/`，提供 search/context-pack。
7. **Simulation / StorySwarm CLI** — session、context packs、turn append、validation、swarm plan/task/output/finalize。
8. **Report / Writing CLI** — report task/validate/apply/list/show；writing context-pack、draft task、apply-draft、review、export。
9. **Web-Safe pi SDK Runtime Bridge** — 将 `agent run --runtime pi-sdk` opt-in AgentSession path、Web-safe SDK tools foundations、mutation tools foundation、structured event stream foundation、async/SSE bridge foundation、browser runtime task UI foundation，以及 Web workflow orchestration 都视为已归档完成项；后续 runtime bridge 扩展必须先新增 fresh active gap 与测试标准，不能把已归档的 SDK/Web orchestration 基础重新描述为待完成工作。
10. **Web Shell Rewire** — 将 template-only business paths 替换为 Web workflow orchestration 控件这一项视为已完成并归档到 `archive/v4-web-workflow-orchestration-archive.md`；job stage、evidence、artifacts、validation errors、audit paths、runtime policy、retry/cancel controls 与 final domain artifact visibility 应由回归测试持续覆盖，后续 Web UI 扩展必须新增 fresh gap 与 Playwright UI-only acceptance。
11. **End-to-End Acceptance** — 两个 source fixture，十轮 browser run，必须有 pi-backed semantic evidence，无 console/direct API/fixture 特判。

## 13. 成功标准

未来业务流程测试只有满足以下条件才算成功：

- semantic work 由 NovelFabric pi SDK runtime wrapper 在 NovelFabric skills 约束下执行；
- 非技术 Web session 未暴露 raw dangerous tools；
- cards、context packs、role actions、swarm outputs、reports、chapter drafts 都是真实 artifacts，而不是 UI templates；
- 每个 applied write 都经过 `novelfabric` CLI/shared services；
- 关键输出均引用 workspace evidence；
- capability / protected path rules 被执行；
- Web controls 只 orchestrate CLI-backed operations。

## 14. 明确非目标

- 不把 NovelFabric-owned OpenAI/Anthropic provider layer 作为 V4 主线。
- 不依赖用户普通 global pi extension set 来保证 mono app 安全。
- 不把隐藏数据库作为唯一事实源。
- 不给 role agent 默认 shell/network/arbitrary path 权限。
- 不做 Web-only business generation path。
- 不复制参考项目实现代码。
- 不破坏 frozen external swarm REST/MCP shape。
