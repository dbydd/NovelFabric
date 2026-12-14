# B3 验证闭环盲审
## Verdict
- overall: yellow
- scope: 仅基于 package scripts、顶层构建配置、README、test/**、fixtures/**、以及非破坏性命令输出，评估本仓库是否具备可重复执行的验证闭环；不做规格符合性审查。
- method: 检查 `package.json`、`README.md`、`playwright.config.ts`、`vitest.config.ts`、`tsconfig*.json`、`vite.config.ts`、`.gitignore`、关键 CLI/acceptance/E2E 测试与 fixture；执行 `npm run`、`npm run cli -- --help`、`find . -name 'test_novel.txt'` 等只读命令核对入口可见性与前置条件。

## Findings
| ID | Severity(P0-P3) | Confidence(high/medium/low) | Category | Evidence | Expected | Actual | Suggested fix |
| --- | --- | --- | --- | --- | --- | --- | --- |
| B3-01 | P1 | high | Missing fixture / E2E repeatability | `test/e2e/source-workflow.spec.ts:33-45` 直接读取仓库根的 `test_novel.txt`；`find . -name 'test_novel.txt'` 无结果；`.gitignore:12-14` 使用 `test*` 广泛忽略，进一步提高该文件漏提交概率。 | E2E workflow 应使用已提交 fixture，或在测试内自生成输入文件，确保 fresh checkout 可直接复现。 | 当前 workflow E2E 依赖一个仓库中不存在的根目录输入文件，干净检出下不可重复执行。 | 把输入样本移入 `fixtures/` 并在测试中引用，或在 `beforeEach` 中临时生成文件；同时收紧 `.gitignore` 的 `test*` 规则，避免误伤测试资产。 |
| B3-02 | P1 | high | Hidden local runtime dependency | `scripts/pi-content-acceptance.mjs:200-217` 和 `scripts/pi-sdk-acceptance.mjs:158-175` 都要求 `~/.config/novelfabric/pi/settings.json`/`$XDG_CONFIG_HOME/novelfabric/pi/settings.json` 与凭据存在；`test/acceptance/pi-content-acceptance-config.test.ts:125-140` 明确断言缺失配置时必须 hard-fail。 | acceptance 入口应给出可自举的 bootstrap/mock 路径，或至少在单一入口中自动检查并明确生成步骤，使验证可重复。 | `test:pi-acceptance` / `test:pi-sdk-acceptance` 依赖本机 XDG 配置、模型角色、外部 provider 凭据与 `pi` 运行时，属于仓库外隐含知识；缺失时直接失败。 | 增加一个公开的 bootstrap 命令（例如准备最小 runtime config、校验 provider 凭据、输出 checklist），或提供离线 stub/provider mock acceptance 模式，把“可跑”和“真连外部模型”拆开。 |
| B3-03 | P2 | high | Validation chain discoverability | `package.json:9-25` 暴露了 `build`、`typecheck`、`lint`、`test`、`test:acceptance`、`test:e2e`、`test:e2e:workflow`、`test:pi-sdk-acceptance`、`web:build` 等入口；`README.md:30-52` 只按段落列出命令，没有单一总入口。 | 应存在一个从 clean checkout 到完整验证的聚合命令/脚本，或至少有明确分层（快速、本地、完整）验证矩阵。 | 验证入口齐全但分散；完整闭环需要人工拼接多个命令，并自行判断是否还要补跑 `web:build`、`test:e2e:workflow`、`test:pi-sdk-acceptance`。 | 增加 `npm run verify:full`（或 `test:full`）聚合脚本，并在 README 中明确“最小本地验证 / 完整 CI 级验证 / 需外部凭据的验证”三层入口。 |
| B3-04 | P2 | medium | Setup transparency / tooling prerequisite | `README.md:24-28` 要求先 `npm install`；但只读探测 `npm run cli -- --help` 实际返回 `sh: tsx: command not found`，说明 CLI 入口本身没有自解释降级，而是直接依赖本地已安装 devDependencies；`package.json:22` 的 `cli` 也直接绑定 `tsx src/cli.ts`。 | 对常用验证入口，仓库应在缺依赖时给出更直接的可执行提示，降低“命令不可用但原因不明”的摩擦。 | 在未安装依赖的环境里，CLI help 无法展示命令面，只能报 shell 级错误；这不阻止仓库可用，但会降低首次验证可执行性。 | 可保留 `tsx` 方案，但建议增加一个 bootstrap/doctor 命令或 README 显示的“一键准备 + 验证”片段，例如 `npm install && npm run typecheck ...`，并在 CI/本地脚本里先做依赖存在性检查。 |

## Confirmed strengths
- 验证入口覆盖面明确：`package.json:9-25` 同时提供构建、类型检查、lint、Vitest、acceptance、Playwright、Web build、CLI 入口，命名整体可理解。
- README 的起手路径相对清晰：`README.md:22-52` 给出了安装、基础验证、CLI smoke、Playwright 入口，至少能让审查者知道有哪些验证层次。
- 单测/CLI 验证具备良好的隔离性：`test/cli/workflow.test.ts:28-52`、`test/e2e/helpers/bridge-fixture.ts:26-57` 都会复制 `fixtures/workspaces/valid-basic` 到临时目录运行，避免污染仓库状态。
- fixture 工作区是结构化且可复制的：`fixtures/workspaces/valid-basic/.novelfabric/workspace.json:1-5` 与 `fixtures/workspaces/valid-basic/.novelfabric/capabilities.toml:1-6` 提供了稳定 workspace 骨架与权限模型，适合重复验证。
- CLI 输出契约有结构化约束：`test/cli/cli-json.test.ts:11-38` 用 Zod 校验 envelope，能把“命令是否成功”和“输出结构是否稳定”分开验证。
- E2E 基础设施考虑了可重复性：`playwright.config.ts:3-17` 固定串行、失败保留截图/trace；`test/e2e/helpers/bridge-fixture.ts:67-164` 随机分配 50000+ 端口并等待 HTTP OK，再执行浏览器步骤。
- acceptance 对缺失前置配置采取显式失败而不是静默跳过：`test/acceptance/pi-content-acceptance-config.test.ts:125-140` 这一点有助于暴露环境缺口，而不是制造假绿。

## Blind-only notes
- `plan.md` 与 `progress.md` 在仓库根目录未找到（读取返回 ENOENT），因此本次判断完全基于可见脚本、测试、fixture 与配置表面，而不是执行计划上下文。
- 从盲审角度看，仓库已经具备“多层验证面”，问题主要不在入口缺失，而在“完整闭环仍需仓库外配置/文件/人工组合命令”。
- `test:acceptance` 当前只串到 `vitest ... && npm run test:pi-acceptance`（`package.json:17-19`），而 `test:pi-sdk-acceptance`、`test:e2e`、`test:e2e:workflow`、`web:build` 是平行入口；这更像“验证拼图”，尚未形成单命令闭环。