# B2 实现自洽盲审
## Verdict
- overall: yellow
- scope: 仅基于仓库实现与测试表象，审查 CLI 命令树、模块组织、workspace 落盘模型、fixture、测试与脚本/配置之间是否自洽；未读取权威设计文档。
- method: 读取 `package.json`、`src/**`、`test/**`、`fixtures/**`、`README.md` 与顶层 TS/ESLint/Playwright/Vitest 配置；做只读命令检查。额外尝试运行 `npm test`、`npm run typecheck`、`npm run build`，但当前工作区未安装依赖，实际验证受限（`vitest: command not found` / `Volta error: Could not locate executable tsc`）。

## Findings
| ID | Severity(P0-P3) | Confidence(high/medium/low) | Category | Evidence | Expected | Actual | Suggested fix |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B2-01 | P1 | high | workspace fixture / doctor contract | `src/workspace/layout.ts:43-45` 将 `simulation/active-session.txt` 设为必需；`test/workspace/doctor.test.ts:14-24` 断言 `valid-basic` fixture 完全有效且 `presentCount === canonicalLayout.length`；但 `fixtures/workspaces/valid-basic/simulation/` 目录下只有 `context-packs/`、`logs/`、`sessions/`、`turns/`，没有该文件。 | canonical layout、fixture 与 doctor 测试应三者一致。 | layout 要求一个 fixture 中不存在的必需文件，导致“实现定义”和“fixture/测试假设”不一致。 | 二选一：要么把 `simulation/active-session.txt` 补进 fixture/materializer 覆盖并让测试真实通过；要么把它从 `canonicalLayout` 的 required 集合中降级/移除。 |
| B2-02 | P2 | high | 数据落盘模型错位 | `src/workspace/layout.ts:14-15` 只把 `imports/` 与 `imports/source/` 定义进 canonical workspace；但 `src/knowledge/index.ts:254-264` 的 `SOURCE_DIRECTORIES` 还包含 `imports/normalized`；fixture 中也没有 `imports/normalized`。 | workspace canonical layout 与知识索引扫描目录应使用同一套落盘模型。 | knowledge 模块把一个未进入 canonical layout、fixture 也未物化的目录当成标准扫描源之一。即使缺失时实现可能容忍，它仍暴露出目录模型有两套定义。 | 统一目录模型：要么把 `imports/normalized` 纳入 layout/materializer/fixture，要么从 `SOURCE_DIRECTORIES` 中移除并只扫描已规范化的 canonical 目录。 |
| B2-03 | P1 | high | capability / write-path 自洽性 | `src/commands/knowledge.ts:36-40` 要求 `knowledge rebuild` 提供 `--actor`；`src/commands/context-pack.ts:15-17` 要求 `context-pack build` 提供 `--actor`；`src/workspace/project.ts:456-457` 明确生成 `knowledge.rebuild` 与 `knowledge.query` capability；但 `src/knowledge/index.ts:398-403` 和 `src/knowledge/index.ts:603-608` 写文件时没有把这些 domain capability 传给 `writeWorkspaceFile`；而 `src/workspace/files.ts:521-546` 对普通文件写入默认只接受 `files.write` / `project.manage`，`authorizedCapability` 只有显式传入才生效。 | 既然命令/API 暴露了 `knowledge.rebuild` / `knowledge.query` actor 语义，底层写路径应真正消费这些 capability。 | 当前 knowledge 路径表面上是 domain capability 驱动，底层实际上仍依赖 `files.write` 或 `project.manage`；knowledge capability 更像“名义存在”，未贯通到实际写权限。 | 在 knowledge 写路径显式传入 `authorizedCapability`（如 `knowledge.rebuild` / `knowledge.query` 或专门的 `context-pack.build`），并补一组 capability-denied / capability-allowed 测试验证闭环。 |
| B2-04 | P3 | high | CLI 命名/参数一致性 | `src/commands/workspace.ts:31-60` 中，`workspace doctor` 用 `--path`，而 `workspace inspect` / `validate` / `materialize` 都用 `--workspace`；`README.md:43-45` 和 `test/cli/cli-json.test.ts:59-66` 也沿用 `doctor --path`。 | 同一家族 workspace 子命令应尽量共享同一参数命名，降低脚本与记忆成本。 | 同一命令树里混用 `--path` 与 `--workspace`，语义接近但调用姿势不一致。 | 将 `workspace doctor` 对齐为 `--workspace`，或同时兼容 `--path`/`--workspace` 并在帮助文本中标注别名。 |

## Confirmed strengths
- CLI 总装配与 README 顶层命令树基本一致：`src/cli.ts:27-56` 注册了 `config/workspace/project/files/runtime/agents/agent/skills/import/cards/memory/knowledge/recall/context-pack/simulation/swarm/timeline/report/writing/workflow/external-swarm/web`，与 `README.md` 的命令面描述基本匹配。
- workspace 落盘模型是清晰可见的，而不是隐含在运行态里：`src/workspace/layout.ts:10-55` 明确列出 canonical 目录与文件；`src/workspace/project.ts:408-499` 提供默认物化内容；`fixtures/workspaces/valid-basic/` 也按同类结构组织，能看出项目、卡片、记忆、时间线、simulation、writing、reports、knowledge 派生物的文件化边界。
- 共享文件服务与审计链路成形：`src/workspace/files.ts` 统一处理 read/glob/stat/write/append/patch/protection；`test/workspace/files.test.ts:74-155` 明确覆盖原子写、append、patch、hash 冲突和 audit log，说明“所有变更经共享写路径”在实现层面是可见的。
- Vitest/Playwright 的职责分层相对清楚：`vitest.config.ts:3-6` 只收 `test/**/*.test.ts`；`playwright.config.ts:1-12` 单独指向 `test/e2e`；`package.json` 把 `test`、`test:e2e`、`test:e2e:workflow` 分开，结构上是自洽的。
- 多个领域模块都显式把产物落回 workspace 文件：例如 `src/simulation/index.ts` 写 `simulation/sessions/**`、`simulation/context-packs/**`、`simulation/turns/**`，`src/report/index.ts` 写 `reports/tasks/**` 和 `reports/**`，`src/writing/index.ts` 写 `writing/context-packs/**`、`writing/drafts/**`、`writing/chapters/**`，从实现上能看出明确的“文件即事实/产物”模型。

## Blind-only notes
- 仅从实现表象看，项目主干更偏“共享 workspace 服务层 + 命令薄封装 + 文件化 domain artifacts”，并非重后端状态机；这一点在模块划分上是稳定的。
- `timeline` 在 `src/commands/timeline.ts:3-8` 目前只是占位命令描述，没有展开 deterministic 子命令；`test/cli/cards-memory.test.ts:146-149` 还明确断言它不包含 `materialize`。这说明仓库实现承认 timeline 仍是受限/未展开面，而不是遗漏注册。
- 当前环境缺少已安装依赖，因此无法完成真实的 typecheck / test / build 复验；本次结论主要依赖源码、fixture 和测试代码的静态一致性，而非运行结果。