# B1 上手体验盲审
## Verdict
- overall: yellow
- scope: 仅基于盲审允许面检查首次进入仓库的可发现性与可启动性；读取了 `README.md`、`ROADMAP.md`、`package.json`、`fixtures/workspaces/valid-basic/**`、顶层目录结构、`test/**` 清单，并尝试查看 CLI `--help` 输出。
- method: 只做表面入口审查，不读取权威设计/状态文档；通过 `ls`/`find`/`grep`/只读 shell 查看目录、脚本、fixture 和帮助入口。

## Findings
| ID | Severity(P0-P3) | Confidence(high/medium/low) | Category | Evidence | Expected | Actual | Suggested fix |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B1-01 | P1 | high | 入口一致性 | `README.md:5-6, 22-52, 112` 把仓库描述为“根目录 V4 TypeScript mono app”，且声明旧 `backend/`、`frontend/`、`novelfabric_v4_mono/` 已退出主线；但 `ROADMAP.md:7-39` 仍以 Rust backend、单独 frontend shell、Docker phase 为主线叙述。 | 首次进入时，README 与 ROADMAP 至少应给出一致的当前起点，避免新人判断错主线。 | 仓库同时暴露两套明显不同的路线图，README 与 ROADMAP 的技术方向不一致。 | 更新或归档 `ROADMAP.md`，在文件开头明确“历史路线图/当前仍适用范围”，或补一个指向当前入口的醒目说明。 |
| B1-02 | P2 | high | Quick start 可操作性 | `README.md:30-46` 的“快速开始”提供的是验证命令和 fixture smoke：`typecheck/lint/test/build/web:build`、`config path`、`workspace doctor --path fixtures/workspaces/valid-basic`、`web demo --dry-run`。 | 新人除了“验证仓库能跑”，还应能从入口文档直接看懂“第一次真实使用要做什么”。 | 当前更像“仓库验证清单”，而不是“首次上手路径”；命令主要围绕现成 fixture，自建/打开一个真实工作区的第一步不够直观。 | 在 README 增加“First 10 minutes”一节，按顺序给出：安装依赖 → 看 CLI 帮助 → 选择 fixture 或创建工作区 → 跑一个最小真实流程。 |
| B1-03 | P2 | high | 环境前置条件 | `README.md:26-27` 只写了 `npm install`；`README.md:48-52` 直接给出 Playwright E2E；`package.json:20-25` 显示存在 `playwright`/`vite`/`vue-tsc`/`tsx` 依赖；`package.json:1-63` 未声明 `engines` 或 `packageManager`。 | 首次启动前应明确 Node 版本、推荐包管理器，以及 E2E 所需浏览器安装等前置条件。 | 新人可以看到要执行哪些命令，但看不到推荐 Node 版本、是否必须用 npm、以及 Playwright 浏览器是否需额外安装。 | 在 README 增加 prerequisites 段落；在 `package.json` 增加 `engines`/`packageManager`；为 E2E 补一条浏览器安装说明。 |
| B1-04 | P2 | medium | Fixture 自解释性 | `fixtures/workspaces/valid-basic/AGENTS.md:1-3` 与 `fixtures/workspaces/valid-basic/project.md:1-3` 都只有一句描述；目录树却很深（见 `fixtures/workspaces/valid-basic` 列表，含 `agents/`、`cards/`、`memory/`、`simulation/`、`timeline/`、`writing/` 等多层结构）。 | 作为“首个样例工作区”，fixture 最好能解释关键目录各自用途、推荐从哪里看起、适合配合哪些 CLI 命令。 | 目前 fixture 结构完整，但文档注释极少，初看更像骨架而非教学样例。 | 在 `fixtures/workspaces/valid-basic/` 下补一个简短 `README.md`，标注关键文件、建议命令和预期输出。 |
| B1-05 | P3 | high | 测试入口分层 | `package.json:14-25` 暴露 `test`、`test:runtime`、`test:contracts`、`test:acceptance`、`test:pi-acceptance`、`test:pi-sdk-acceptance`、`test:e2e`、`test:e2e:workflow` 多个入口；`README.md:30-52` 只解释了其中一部分。 | 新人应能快速知道“我改 CLI / Web / workspace 时，最该先跑哪组测试”。 | 测试脚本命名覆盖面广，但缺少一张“用途/耗时/适用变更”的对照说明。 | 在 README 加一个测试矩阵，标明每个脚本覆盖范围、推荐触发场景和是否属于完整验收。 |

## Confirmed strengths
- `README.md` 位于仓库根目录且可见性高，第一页就给出项目定位、快速开始和目录概览，入口不是隐藏的。
- `package.json` 的脚本命名整体清晰，至少能从名字直接看出 CLI、Web、Vitest、Playwright 几条主线。
- `fixtures/workspaces/valid-basic/` 提供了完整的工作区骨架，能帮助新人直观看到这是一个“文本优先工作区”而非黑盒服务。
- `README.md:43-45` 给出了具体 smoke 命令，说明项目至少考虑了 CLI、workspace doctor 和 Web demo 三种验证面。
- `test/` 目录按 `cli/`、`workspace/`、`web/`、`workflow/`、`e2e/` 等分区，表面结构上较容易推断测试职责。

## Blind-only notes
- 本次盲审严格避开了 `AGENTS.md`、`PROJECT.md`、`PRODUCT_SPEC*.md`、`CODEX_INFO.md`、`STATE.md`、`docs/architecture/**`、`docs/qa/**` 等权威文档，因此结论只代表“首次从仓库表面进入”的体验，不评价深层设计是否合理。
- 按委托说明尝试读取 `plan.md` / `progress.md`，但当前工作树中未找到这两个文件；本报告因此仅依据仓库可见入口材料完成。
- 尝试执行 `npm run cli -- --help`、`npm run cli -- workspace --help`、`npm run cli -- web --help` 时，当前环境因未安装依赖而停在 `tsx: command not found`；这说明 CLI 帮助本身未能在“未安装依赖”的裸仓库状态下直接验证，但不等同于安装后仍会失败。
