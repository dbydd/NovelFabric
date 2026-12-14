# NovelFabric

![NovelFabric logo](./assets/logo/novelfabric-logo-large.svg)

NovelFabric 当前主线是一个位于仓库根目录的 **V4 TypeScript mono app**：`novelfabric` CLI、可选 Vue Web shell，以及受控 pi agent bridge 共享同一套工作区服务层。

核心约束：

- 文本优先，项目事实必须落在可审计文件中
- CLI-first，Web 只是共享服务层上的显式适配面
- agent 推理外置，NovelFabric 负责工作区原语、校验、保护与审计
- external swarm HTTP/MCP 兼容面保持可用

## 当前能力范围

- `novelfabric` CLI 覆盖：`config`、`workspace`、`project`、`files`、`runtime`、`agents`、`agent`、`skills`、`import`、`cards`、`memory`、`knowledge`、`recall`、`context-pack`、`simulation`、`swarm`、`report`、`writing`、`workflow`、`external-swarm`、`web`
- 工作区原语：受限读写、路径保护、workspace doctor、模板与 capability manifest、上下文包、验证与报告
- 语义导入、canonical resource materialization、workflow 编排、domain artifact 落盘
- external swarm REST/MCP 兼容适配
- 可选 Vue Web shell 与 Playwright UI-only 验收

## 快速开始

### Prerequisites

- Node / npm：使用仓库当前声明的 `engines` 与 `packageManager`（见 `package.json`），推荐按 `PROJECT.md` 中的 Volta-managed Node/npm 执行
- 安装依赖：`npm install`
- 若要跑 Playwright 浏览器门禁：确保本机已有 Playwright 浏览器缓存/安装
- 若要跑 `test:pi-acceptance`：需提前准备 NovelFabric-owned pi config（默认 `~/.config/novelfabric/pi/`）以及可用的外部 LLM credentials；缺失时该门禁会失败而不是跳过

### First 10 minutes

```sh
npm install
npm run cli -- config path --json
npm run cli -- workspace doctor --path fixtures/workspaces/valid-basic --json
npm run cli -- web demo --port 50021 --dry-run --json
```

### Verify matrix

Quick verify（本地默认回归入口）：

```sh
npm run verify:quick
```

Full verify（完整本地/浏览器门禁；会包含较慢的 workflow E2E，但不包含需要外部凭据的 pi 内容门禁）：

```sh
npm run verify:full
```

Credentials required（需要 NovelFabric pi config + 可用模型/密钥；默认不包含在 `verify:full` 或 `test:acceptance` 中）：

```sh
npm run test:pi-acceptance
npm run test:pi-sdk-acceptance
```

等价根目录验证命令：

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm run web:build
npm run format:check
```

常用 CLI smoke：

```sh
npm run cli -- config path --json
npm run cli -- workspace doctor --path fixtures/workspaces/valid-basic --json
npm run cli -- web demo --port 50021 --dry-run --json
```

`test:acceptance` 当前仅覆盖仓库内 acceptance/workflow contract 与 verify 分层一致性，不会自动拉起 `test:pi-acceptance`。若需要内容级 LLM 证明，请单独运行上面的 credentials-required 门禁。

Playwright 浏览器门禁分层：

```sh
npm run test:e2e
npm run test:e2e:workflow
```

- `test:e2e`：稳定的浏览器基础门禁
- `test:e2e:workflow`：更重的 source-workflow 浏览器证据门禁，使用 canonical fixture `fixtures/acceptance/test_novel.txt`

## 配置

NovelFabric 默认使用自己的 XDG 配置目录：

- macOS / Linux: `~/.config/novelfabric/`
- with XDG: `$XDG_CONFIG_HOME/novelfabric/`

其中 V4 pi 包装运行时默认位于：

```sh
$XDG_CONFIG_HOME/novelfabric/pi/
```

若未设置 `XDG_CONFIG_HOME`，则回退到：

```text
$HOME/.config/novelfabric/pi/
```

初始化 NovelFabric-owned runtime envelope：

```sh
npm run cli -- runtime materialize --actor main_agent --json
```

`runtime materialize` 现在会写出：

- NovelFabric-owned `settings.json` / Web-safe policy / metadata-only extension records
- 最小 model-role skeleton：workflow `modelDefaults=generic-writer`，acceptance `testModelDefaults=flash-vibe`
- 占位 provider 值，提醒后续在仓库外补真实 provider/credentials

`runtime materialize` 不会做的事：

- 不写入真实 credentials 或 provider secrets
- 不放宽 `allowGlobalPiConfig: false` 或 Web-safe tool policy
- 不把 metadata-only extensions 变成已安装可执行扩展
- 不让 `npm run test:pi-acceptance` 自动通过；该门禁仍要求外部可用模型与凭据

配置优先级：

```text
workspace pins < XDG config < packaged defaults < env fallback < CLI flags
```

## 开发

启动 Web shell 开发服务器：

```sh
npm run web:dev
```

预览构建结果：

```sh
npm run web:preview
```

## 目录概览

```text
src/         V4 TypeScript CLI、workspace services、Web shell、bridge
test/        Vitest 与 Playwright 验收
fixtures/    工作区与流程 fixture
docs/        架构、QA 与研究文档
assets/logo/ Logo 与图标资源
```

## Logo 资产

- 大 logo: `assets/logo/novelfabric-logo-large.svg`
- 桌面图标: `assets/logo/novelfabric-icon-app.svg`
- 网页/Favicon 图标: `assets/logo/novelfabric-icon-web.svg`

## 说明

旧 `backend/`、`frontend/` 和 `novelfabric_v4_mono/` staging 目录已经退出主线。README 以当前根目录 V4 mono app 的可验证状态为准。
