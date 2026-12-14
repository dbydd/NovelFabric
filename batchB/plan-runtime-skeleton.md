## Review
- Correct:
  - G-07 的问题判断成立：`runtime materialize` 目前只会写出 runtime root / settings / policy / metadata-only extensions，不会补齐 workflow/acceptance model role skeleton。证据：`src/runtime/config.ts:208-227` 的 `defaultRuntimeSettings()` 只写 `schemaVersion/runtime/owner/actor/policyProfile/allowGlobalPiConfig/directories/notes`；`materializeRuntimeConfig()` 仅调用该默认 settings 并写 policy + extension metadata，未写 `modelDefaults` / `testModelDefaults` / provider 相关字段（`src/runtime/config.ts:298-326`）。
  - 当前 hard gate 已经把模型角色拆分为 workflow=`generic-writer`、acceptance=`flash-vibe`，且缺失时硬失败。证据：`scripts/pi-model-roles.mjs:1-54`；`test/acceptance/pi-content-acceptance-config.test.ts:72-141`；`src/agent-runtime/tasks.ts:929-950`。
  - 文档与 QA 已明确 XDG/runtime 路径和角色分层目标，但实现链路未闭环。证据：`docs/architecture/v4-cli-workspace-harness-plan.md:93-100`、`docs/architecture/v4-cli-command-contract.md:147-167`、`docs/qa/v4-full-usability-acceptance.md:128-135,222-235`。

- Note:
  - `plan.md` / `progress.md` 在当前仓库根目录不存在；我改为直接基于任务指定的审查输入与仓库现状取证。证据：`find **/plan.md`、`find **/progress.md` 返回空；根目录 `ls` 亦无两文件。
  - `fixtures/acceptance/test_novel.txt` 现已存在，不再是本次 G-07 的 blocker。证据：`test -f fixtures/acceptance/test_novel.txt && echo yes` 返回 `yes`。

- Fixed:
  - 无。本任务要求只读规划，未修改代码。

- Blocker:
  - 无单独 blocker；但若不把 runtime 初始化、README/QA/STATE 口径和测试分层一起修，G-07 会继续以“文档说已支持，用户实际仍需手工补 settings”为形式反复出现。

## G-07 最小一致性修复路径

### 1) 需要改哪些文件

#### 核心实现（必须）
1. `src/runtime/config.ts`
   - 给 `defaultRuntimeSettings()` 增加最小 role skeleton；或新增一个内部 helper 由 `materializeRuntimeConfig()` 写入。
   - 最小字段应至少覆盖：
     - `defaultProvider`
     - `defaultModel: "generic-writer"`
     - `defaultThinkingLevel: "medium"`（或当前项目统一默认值）
     - `modelDefaults = { provider, model: "generic-writer", thinking, purpose: "production" }`
     - `testModelDefaults = { provider, model: "flash-vibe", thinking, purpose: "testing" }`
   - 这里的关键不是填真实凭据，而是把“角色骨架”和“仍需用户补 provider/credentials”的状态区分开。

2. `src/commands/runtime.ts`
   - `runtime materialize` 的说明/返回 JSON 需要显式标出：
     - 已生成 role skeleton；
     - 仍需用户补 provider endpoint / credentials（如果 skeleton 里 provider 只是占位）；
     - extension 仍是 metadata-only。
   - 最小改动可以只改 `.description(...)` 与输出 envelope 中附加一个 `nextSteps`/`initializationState` 字段，无需新增命令。

#### 测试（必须）
3. `test/runtime/config.test.ts`
   - 现有测试只断言 materialize 后 settings 有 schema/actor/allowGlobalPiConfig（`test/runtime/config.test.ts:61-90`），未断言 role skeleton。
   - 需要新增断言：materialize 后默认 settings 已包含 `modelDefaults`、`testModelDefaults`、`defaultModel` 等最小骨架；且 workflow=generic-writer、acceptance=flash-vibe、purpose 正确分离。
   - 还要补“不覆写用户已有 settings”的回归，保持现有 `does not overwrite existing materialized files` 语义（`test/runtime/config.test.ts:93-101`）。

4. `test/commands/runtime.test.ts`
   - 增加 CLI 级断言：`runtime materialize --json` 返回里要能看出 role skeleton 已初始化，或至少 `runtime config inspect` 紧随其后可读到 skeleton。
   - 保持现有 `runtime doctor` 缺 SDK export 时 exit code=2 的 hard gate 不变（`test/commands/runtime.test.ts:47-78`）。

5. `test/acceptance/pi-content-acceptance-config.test.ts`
   - 新增一条“materialize 的 settings skeleton 与 `scripts/pi-model-roles.mjs` 兼容”的测试，避免 runtime config 默认骨架和 acceptance hard gate 再次漂移。
   - 重点不是跑真实 LLM，而是验证 skeleton 结构可被 `resolvePiModelRoles()` 接受，或只差明确 provider/credential 占位。

#### 文档/状态（最小必要）
6. `README.md`
   - 在“配置”或 “Credentials required” 段补一小节：
     - `runtime materialize` 现在会生成 model role skeleton；
     - 用户仍需补 provider/credentials；
     - `test:pi-acceptance` 不包含在 `verify:full`。
   - README 已有 verify 分层，但还没说清 `runtime materialize` 到底完成了哪一步、没完成哪一步（`README.md:54-115`）。

7. `docs/qa/v4-full-usability-acceptance.md`
   - 在 Runtime Policy Tests / Hard pi-backed content gate 旁补一句：
     - materialize 负责生成 NovelFabric-owned runtime envelope + role skeleton；
     - 真正 provider reachability 与 credentials 仍由 `test:pi-acceptance`/`test:pi-sdk-acceptance` 负责。
   - 这样可避免 QA 文档被误读成“materialize 后即可直接通过 hard pi gate”。

8. `docs/qa/README.md`
   - 补一条 onboarding note，直链 `runtime materialize` + model roles 分层说明。

9. `STATE.md`
   - 最小更新 current status / known notes：
     - 如果完成实现，写明 “runtime materialize now seeds workflow/acceptance role skeleton, but credentials remain external precondition”。
   - 不建议把 G-07 写成“已彻底解决 LLM 配置”；只能写成“初始化链补齐，credentials 仍为外部前置条件”。

#### 可选同步文档（建议但非 Batch B 最小闭环必须）
10. `docs/architecture/v4-cli-command-contract.md`
11. `docs/architecture/v4-cli-workspace-harness-plan.md`
   - 这两份文档已经声明 model role 目标，但没有显式说 materialize 是否会 seed skeleton。若本轮只求 Batch B 最小一致性，至少要补一句“materialize seeds role skeleton, not live credentials”。

### 2) 最小改动策略

#### 推荐方案：直接让 `runtime materialize` 写 skeleton
这是最小且最一致的路径，优于再加一个新命令。理由：
- `docs/reviews/turn1_gaps.md:239-250` 已明确问题核心就是 materialize 后默认配置不完整；
- 现有用户提示也直接让用户先跑 `runtime materialize`（`src/agent-runtime/tasks.ts:929-943`，`scripts/pi-content-acceptance.mjs:216`）；
- 新增 `runtime init-model-roles` 之类命令会把初始化链拆散，增加 README/QA/onboarding 成本。

#### skeleton 内容边界
最小安全写法应满足：
- 写入模型角色名与 purpose；
- 不写真实 key；
- provider 若必须存在，可用明确占位字符串，并让 hard gate 继续在不可用时失败；
- 保持 `allowGlobalPiConfig: false` 不变（`src/runtime/config.ts:214-216`），不要借 G-07 悄悄放宽权限边界。

#### 文档口径
需要统一成下面一句话：
- `runtime materialize` = 物化 NovelFabric-owned runtime envelope + model role skeleton。
- 不是：自动完成真实 provider 配置、自动注入凭据、自动让 `test:pi-acceptance` 通过。

### 3) 需要哪些测试

#### 必跑测试
1. `npm run test:runtime`
   - 覆盖 `test/runtime/config.test.ts` 和 `test/commands/runtime.test.ts`，直接命中 G-07。

2. `npm run test:contracts`
   - 保证 acceptance contract 文档/模板层未被破坏；G-07 会触及 QA 文档口径。

3. `npm test`
   - 捕获 `test/acceptance/pi-content-acceptance-config.test.ts` 与其它跨层测试回归。

4. `npm run typecheck`
5. `npm run lint`
6. `npm run build`
7. `npm run format:check`

#### 如 README / STATE / QA 文档有改动，仍建议保留
8. `npm run web:build`
   - 不是因为 G-07 触 Web，而是项目级根目录 V4 文档/状态更新通常按统一 gate 收口；且 AGENTS/STATE 已把它作为标准回归链的一部分。

#### 可选但不要求作为 G-07 局部修复阻塞项
9. `npm run test:acceptance`
   - 若只改 runtime config + docs，理论上不是最小必跑，但如果 acceptance contract 引用 runtime/init 语义，建议一并跑。

10. `npm run test:pi-acceptance`
   - 这是不能误伤的 hard gate，但不应被当作本次局部规划的默认必跑项，除非本地已有 NovelFabric-owned pi config + real LLM credentials。
   - 更准确说法：代码合入前的完整回归应跑它；但实现 G-07 skeleton 本身不应依赖新增真实凭据。

### 4) 不能误伤哪些现有 hard gate

1. **不放宽 runtime 安全策略**
   - 不能改动 Web-safe deny 列表与 CLI-only write 原则。证据：`src/runtime/config.ts:230-284`、`docs/qa/v4-full-usability-acceptance.md:128-135`。
   - 尤其不能借“默认配置更好用”把 raw `bash` / raw `write` / raw `edit` / network / arbitrary path 放开。

2. **不覆盖已有用户 settings**
   - 现有 materialize 明确“不覆盖已存在文件”（`test/runtime/config.test.ts:93-101`）。G-07 修复必须保持这一点。
   - 所以 skeleton 写入只能发生在 settings 首次缺失时，或通过显式 opt-in migration/upgrade 路径；不能静默改写用户已有 runtime settings。

3. **不弱化 `test:pi-acceptance` 的 hard-fail 语义**
   - 缺 `testModelDefaults` / 缺真实 LLM 凭据仍必须 fail，而不是 skip。证据：`test/acceptance/pi-content-acceptance-config.test.ts:125-141`、`docs/qa/v4-full-usability-acceptance.md:228-235`、`STATE.md:55-56`。

4. **不把 `flash-vibe` 变成 workflow 默认模型**
   - workflow 仍必须是 `generic-writer`；`flash-vibe` 仅限 acceptance/testing。证据：`scripts/pi-model-roles.mjs:20-43`、`src/agent-runtime/tasks.ts:947-950`。

5. **不把 metadata-only extensions 误报成可执行扩展**
   - 这是 G-08 邻接问题。若本轮改 runtime 输出/文档，必须继续明确 extension 仍是 metadata-only，不是已注入宿主工具。证据：`src/runtime/config.ts:138-188` 与 `docs/reviews/turn1_gaps.md:254-255`。

6. **不改 verify 分层契约**
   - `verify:full` 仍不包含 credentials-required pi gate；README/ROADMAP/QA 应保持一致。证据：`README.md:48-59,80-90`、`ROADMAP.md:7-14`、`docs/qa/README.md:24-36`。

## 建议的实施顺序
1. 先改 `src/runtime/config.ts`，让 skeleton 成为 materialize 的默认产物。
2. 立即补 `test/runtime/config.test.ts`、`test/commands/runtime.test.ts`、`test/acceptance/pi-content-acceptance-config.test.ts`。
3. 再统一 `README.md`、`docs/qa/v4-full-usability-acceptance.md`、`docs/qa/README.md`、`STATE.md` 的口径。
4. 如本轮允许顺手补 architecture 契约文档，再同步 `docs/architecture/v4-cli-command-contract.md` 与 `docs/architecture/v4-cli-workspace-harness-plan.md`。

## 最小验证命令
```bash
npm run typecheck
npm run lint
npm test
npm run test:runtime
npm run test:contracts
npm run build
npm run web:build
npm run format:check
```

若本地具备凭据并做最终整体验收，再额外跑：
```bash
npm run test:acceptance
npm run test:pi-acceptance
npm run test:pi-sdk-acceptance
```

## 风险边界
- 本轮只应解决“runtime 初始化链与 model roles skeleton 的一致性”，不要顺手扩大到 provider 管理 UI、旧 `llm-roles` API、或新的 config 子系统；当前根目录主线并无对应实现面，贸然扩大会把 G-07 变成架构返工。
- 不要把 `README`/`STATE` 写成“runtime fully configured”；正确表述只能是“runtime envelope + role skeleton materialized, credentials/provider reachability still required externally”。
- 如果实现者选择用占位 provider 字符串，需确保不会让 `agent run --runtime pi` 误以为已可执行；最好通过 `runtime doctor` 或 `runtime config inspect` 明确 `initializationState`，而不是把占位值伪装成可用配置。

## 本次取证命令
```bash
ls
find . -name plan.md -o -name progress.md
nl -ba src/runtime/config.ts | sed -n '1,220p'
nl -ba src/runtime/config.ts | sed -n '470,560p'
nl -ba src/commands/runtime.ts | sed -n '1,180p'
nl -ba src/agent-runtime/tasks.ts | sed -n '920,970p'
nl -ba test/runtime/config.test.ts | sed -n '1,260p'
nl -ba test/commands/runtime.test.ts | sed -n '1,220p'
nl -ba test/acceptance/pi-content-acceptance-config.test.ts | sed -n '1,220p'
nl -ba scripts/pi-model-roles.mjs | sed -n '1,180p'
nl -ba README.md | sed -n '1,220p'
nl -ba STATE.md | sed -n '1,220p'
nl -ba docs/qa/v4-full-usability-acceptance.md | sed -n '1,280p'
nl -ba docs/qa/README.md | sed -n '1,180p'
nl -ba ROADMAP.md | sed -n '1,120p'
nl -ba docs/reviews/turn1_gaps.md | sed -n '60,95p;228,255p;350,395p'
nl -ba docs/architecture/v4-cli-command-contract.md | sed -n '145,175p'
nl -ba docs/architecture/v4-cli-workspace-harness-plan.md | sed -n '85,105p'
test -f fixtures/acceptance/test_novel.txt && echo yes || echo no
find fixtures/workspaces/valid-basic -maxdepth 3 | sort | sed -n '1,200p'
git status --short
```