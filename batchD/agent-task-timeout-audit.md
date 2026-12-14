## Review
- Correct:
  - 本轮 diff 中与 `agent task` 直接相关的实现改动只落在 `src/agent-runtime/tasks.ts:1042-1193`，核心是把 `parsePiTaskOutput` 从“取第一个 JSON 块”改为“遍历多个 JSON 候选并优先选择满足 schema 的对象”；对应新增覆盖也只是在 `test/cli/agent-task.test.ts:401-599` 增补两个 **pi-sdk 假模块** 场景，用来验证“前置坏 brace block + 后续有效 JSON”可被接受。这里没有引入新的阻塞/等待逻辑，也没有改 `spawnSync`、超时、重试次数或命令参数。
  - 实际超时发生在真正启动 pi CLI 之前后的运行路径，而不是解析路径：`runPiProcess()` 使用 `spawnSync(...)` 调起 `node_modules/.bin/pi`，超时点在 `src/agent-runtime/tasks.ts:1105-1134`；只有子进程返回后才会进入本轮新改的 `parsePiTaskOutput(...)`（`src/agent-runtime/tasks.ts:1045-1049`, `1164-1193`）。因此这次失败与“解析逻辑是否过宽/过窄”无直接因果关系。
  - 失败测试本身不是这轮新增：`git blame` 显示 `records real pi run status, validates output, and aborts through audited workspace writes` 位于 `test/cli/agent-task.test.ts:160-255`，主体从 2026-06-06 已存在；本轮只是同文件新增了后续 pi-sdk/semantic-import 用例，没有改这条 real pi CLI 测试的执行方式。
  - 环境具备真实 runtime 前置条件：本机 `~/.config/novelfabric/pi/settings.json` 存在，且 `modelDefaults={ provider:"axonhub", model:"generic-writer", thinking:"medium", purpose:"production" }`、`testModelDefaults.model="flash-vibe"`；`node_modules/.bin/pi` 也存在。这说明失败不是“缺配置立即报错”，而是进入真实模型调用后卡住。

- Blocker:
  - 这次 `npm test` 唯一失败更像**历史/环境型波动**，不是本轮 diff 新引入的功能回归。证据：
    - 单独跑整文件一次：`npm test -- test/cli/agent-task.test.ts --reporter=dot` 通过，`10 passed`，总时长 `4.94s`。
    - 只跑目标用例再复现：`npx vitest run test/cli/agent-task.test.ts -t "records real pi run status, validates output, and aborts through audited workspace writes" --reporter=dot` 失败，Vitest 报 `Test timed out in 60000ms`，总时长约 `203s`。
    - 将内部 agent timeout 人工压到 30s 后再次运行：`NOVELFABRIC_AGENT_RUN_ATTEMPTS=1 NOVELFABRIC_AGENT_RUN_TIMEOUT_MS=30000 ...`，失败信息明确变成 `pi process failed ... ETIMEDOUT`，栈落在 `src/agent-runtime/tasks.ts:1132`，说明问题是 **真实 pi CLI / provider 响应耗时过长**，而不是结果解析失败。
    - 直接独立调用 `node_modules/.bin/pi --print --no-tools --no-session ...` 在 120s bash 超时内也未返回，进一步指向外部模型链路延迟/阻塞，而非仓库内同步逻辑回归。
  - 因为 `runPiEngineUntilSchemaValid()` 默认会尝试 3 次（`src/agent-runtime/tasks.ts:1042`），而该测试自身只有 60s case timeout（`test/cli/agent-task.test.ts:255` 的 `}, 60000);`），一旦首轮真实模型调用慢住，Vitest 会先把整个用例杀掉；这会把“外部慢”表现成“测试超时”。

- Note:
  - 对问题 1：判断为**历史/环境型波动优先**，不是当前 diff 新引入回归。当前 diff 解决的是 JSON 解析鲁棒性；现象是 pi CLI / provider 延迟，发生在解析前。
  - 对问题 2：如果目标是“最小修复 `npm test` 当前唯一失败并降低波动”，最小修复应优先落在 **`test/cli/agent-task.test.ts`**，不是 `src/agent-runtime/tasks.ts`。原因：
    - 生产代码现在失败点不是逻辑错误，而是外部依赖慢；
    - 该测试把“真实 pi CLI 调用”放进常规 Vitest 单测套件，本身就容易受 provider 抖动影响；
    - 同文件已经大量使用 `setAgentTaskPiSdkModuleForTesting(...)` 注入 seam 做稳定测试，说明此仓库已接受“单测用 fake sdk / acceptance 用真实 pi”的分层模式。
  - 如果必须给出最小改动方向，建议优先顺序：
    1. **先 focused rerun**：先重跑该单测，最好同时记录一次 `NOVELFABRIC_AGENT_RUN_ATTEMPTS=1`，确认是否持续卡在真实 pi CLI；
    2. **再决定 test-side 修复**：把这条 real pi CLI 用例迁到 `test:pi-acceptance` / 单独 acceptance 脚本，或改成默认走 injectable seam、仅在显式 acceptance 环境下跑真实 CLI；
    3. **最后才考虑 timeout 调整**：若仓库明确要求常规 `npm test` 继续覆盖真实 pi CLI，则只能在 `test/cli/agent-task.test.ts` 提高 case timeout，并最好同时把 `NOVELFABRIC_AGENT_RUN_ATTEMPTS` 固定为 1，避免 3 次重试把等待放大。
  - 不建议把首选修复放在“解析逻辑收紧”。当前证据显示超时发生在 `spawnSync(pi)` 阶段，尚未进入 `parsePiTaskOutput()`；收紧/回退 `src/agent-runtime/tasks.ts:1164-1193` 无法解决这次 timeout。
  - 次要观察：`package.json` 已把 `test:acceptance` 与 `test:pi-acceptance` 分离，说明仓库本来就在把“真实 pi/LLM 证据”从普通测试门禁中拆出来；与此方向一致的最小稳定化修复也应优先发生在测试分层，而不是任务运行实现本身。

### 结论（直接回答）
1. **新引入回归还是历史/环境型波动？**
   - 结论：更像**历史/环境型波动**。失败根因是真实 pi CLI / provider 响应超时，不是本轮 `tasks.ts` 解析 diff 引入的新逻辑回归。
2. **最小修复应落在哪个文件？**
   - 结论：优先落在 **`test/cli/agent-task.test.ts`**（测试分层、focused env gating、或 timeout/attempt 控制），不是 `src/agent-runtime/tasks.ts`。
3. **是否应先做 focused rerun / timeout 调整 / 解析逻辑收紧？**
   - 结论：顺序应是 **focused rerun >（必要时）测试侧 timeout/attempt 调整或迁出常规单测 > 不建议优先做解析逻辑收紧**。

### 本次只读审计使用的证据命令
- `git status --short && git diff --stat && git diff --name-only`
- `git diff -- test/cli/agent-task.test.ts src/agent-runtime/tasks.ts`
- `npm test -- test/cli/agent-task.test.ts --reporter=dot`
- `npx vitest run test/cli/agent-task.test.ts -t "records real pi run status, validates output, and aborts through audited workspace writes" --reporter=dot`
- `NOVELFABRIC_AGENT_RUN_ATTEMPTS=1 NOVELFABRIC_AGENT_RUN_TIMEOUT_MS=30000 npx vitest run test/cli/agent-task.test.ts -t "records real pi run status, validates output, and aborts through audited workspace writes" --reporter=verbose`
- `git blame -L 160,236 -- test/cli/agent-task.test.ts`
- 以及对 `~/.config/novelfabric/pi/settings.json` 是否存在、关键字段值、`node_modules/.bin/pi` 是否存在的定点检查。

### 额外说明
- 按任务要求进行了只读审计并写出结论；未改代码。
- 任务提示要求先读 `plan.md`，但仓库根目录不存在该文件（`ENOENT`），因此本次依据 `progress.md` 与必读项目文档完成审计。