# Batch A Review — G-02 + G-10 Acceptance Docs

## Overall verdict

- **G-02：基本收口，但仍有 1 个 blocker。**
  - `fixtures/acceptance/test_novel.txt` 已恢复，且所有**活动文档/测试/脚本**已统一到该路径。
  - acceptance contract 已新增对 fixture、关键浏览器资产、验收报告模板字段的显式存在性检查。
  - 但 `verify:full` 与 README/ROADMAP 对 credentials-required 入口的描述存在直接矛盾，会导致默认 `verify:full` 在无 pi config/凭据时失败。

- **G-10：基本收口，但仍有 1 个 blocker。**
  - README 已补 `Prerequisites`、`First 10 minutes`、`Verify matrix`。
  - ROADMAP 已从旧 Phase 0-9 改为 historical pointer，不再误导主线。
  - `verify:quick` / `verify:full` / pi credentials 入口已显式暴露。
  - 但同样受 `verify:full` 实际链路包含 `test:pi-acceptance` 的矛盾影响，导致“本地默认回归入口”与“credentials-required 入口”的边界不清。

---

## G-02 review: fixture + docs + acceptance contract

### Correct

- `fixtures/acceptance/test_novel.txt` 已存在，且内容是真实中文小说片段，不是空壳。
  - 证据：`fixtures/acceptance/test_novel.txt:1-9` 包含“第1章 这是哪里”“第2章 钟声之后”“第3章 临时工的选择”。
- `.gitignore` 已显式放行 fixture 路径，降低再次漏提交概率。
  - 证据：`.gitignore:15-17` 新增 `!test_novel.txt`、`!fixtures/acceptance/`、`!fixtures/acceptance/**`。
- 活动文档与测试已统一引用 `fixtures/acceptance/test_novel.txt`。
  - 证据：
    - `README.md:88`
    - `ROADMAP.md:12`
    - `PROJECT.md:18`
    - `CODEX_INFO.md:37,191,199`
    - `docs/qa/README.md:13-14`
    - `docs/qa/v4-full-usability-acceptance.md:50,173`
    - `test/e2e/source-workflow.spec.ts:33`
    - `test/acceptance/v4-full-usability.contract.test.ts:10`
    - `scripts/browser-workflow-check.mjs:9`

### Fixed

- acceptance contract 现在会直接挡住 fixture / 关键浏览器资产缺失。
  - 证据：`test/acceptance/v4-full-usability.contract.test.ts:113-118` 使用 `existsSync` 检查：
    - `fixtures/acceptance/test_novel.txt`
    - `test/e2e/source-workflow.spec.ts`
    - `scripts/browser-workflow-check.mjs`
    - `docs/qa/templates/acceptance-report.md`
- acceptance contract 现在会检查报告模板关键字段，防止模板漂移。
  - 证据：`test/acceptance/v4-full-usability.contract.test.ts:120-133` 检查 `Commit`、`Workspace fixture`、`Workflow job id`、`Event trace path`、`Playwright trace`、`PASS / FAIL / PARTIAL`。

### Blocker

- **`verify:full` 实际包含 credentials-required 门禁，但 README/ROADMAP 声称不包含。**
  - 证据：
    - `package.json:22` 定义 `test:acceptance` 为 `vitest run ... && npm run test:pi-acceptance`。
    - `package.json:28` 定义 `verify:full` 包含 `npm run test:acceptance`。
    - 但 `README.md:54-58` 写的是：`Credentials required ... 不包含在默认 verify:full 中`。
    - `ROADMAP.md:8-11` 也把 `verify:full` 和 `test:pi-acceptance` / `test:pi-sdk-acceptance` 分成不同层级。
  - 影响：没有 NovelFabric pi config 或外部 LLM credentials 的 clean checkout 下，`verify:full` 会在 `test:pi-acceptance` 处失败，和“完整本地/浏览器门禁”的口径冲突。

### Non-blocker

- 归档文档仍保留历史路径表述，例如 `repository-root test_novel.txt` 或 `../test_novel.txt`。
  - 证据：
    - `docs/qa/browser-ui-persistence-smoke-2026-06-05.md:7`
    - `docs/architecture/archive/v4-real-path-partial-coverage-2026-06-08.md:7`
  - 判断：这是合理的归档语境，不应强行改成当前路径，否则会削弱历史真实性。

---

## G-10 review: README / ROADMAP / verify entry points

### Correct

- README 已补全新人上手信息：
  - `README.md:24-30`：Prerequisites，包括 Node/npm、Playwright 浏览器、pi config/凭据。
  - `README.md:31-38`：First 10 minutes，包含 `npm install` 与 3 条 CLI smoke。
  - `README.md:40-58`：Verify matrix，明确 `verify:quick`、`verify:full`、credentials-required 入口。
  - `README.md:80-88`：Playwright 分层，说明 `test:e2e` 与 `test:e2e:workflow` 的定位。
- ROADMAP 已改为 historical pointer，不再把旧 Rust/前端阶段当当前主线。
  - 证据：`ROADMAP.md:3` 明确声明当前主线看 `README.md`、`PROJECT.md`、`CODEX_INFO.md`、`STATE.md` 和 `docs/qa/v4-full-usability-acceptance.md`。
- `package.json` 已暴露聚合入口：
  - `package.json:27`：`verify:quick`
  - `package.json:28`：`verify:full`

### Fixed

- `verify:quick` 与 `verify:full` 已聚合，不再要求新人手动拼长命令。
- `test:pi-acceptance` 与 `test:pi-sdk-acceptance` 被明确标记为 credentials-required，而不是混进普通 README 的“默认本地验证”语境。
- docs/qa 已把 `test:pi-acceptance` 描述为 hard gate，而不是可跳过门禁。
  - 证据：
    - `docs/qa/README.md:24-30`
    - `docs/qa/v4-full-usability-acceptance.md:220-226`

### Blocker

- 同 G-02：**`verify:full` 的脚本定义与文档分层不一致。**
  - 证据同上：`package.json:22,28` vs `README.md:54-58` vs `ROADMAP.md:8-11`。
  - 这会直接影响 G-10 的核心目标——降低新人上手与完整验证的隐含知识。

### Residual risk

- `test:acceptance` 这个命令名本身容易误导：它看起来像“本地 acceptance”，但实际包含 `test:pi-acceptance`。
  - 证据：`package.json:22`。
  - 建议后续把入口拆得更清楚，例如：
    - `test:acceptance:local`（不含 pi credentials）
    - `test:acceptance:with-pi`（包含 `test:pi-acceptance`）
    - 或在 README 中明确说明 `test:acceptance` 会触发 pi gate。

---

## Evidence summary

| 检查点 | 状态 | 证据 |
| --- | --- | --- |
| `fixtures/acceptance/test_novel.txt` 存在 | ✅ | `fixtures/acceptance/test_novel.txt:1-9` |
| 活动文档统一引用 fixture 路径 | ✅ | `README.md:88`, `ROADMAP.md:12`, `PROJECT.md:18`, `CODEX_INFO.md:37,191,199`, `docs/qa/README.md:13-14`, `docs/qa/v4-full-usability-acceptance.md:50,173` |
| 活动测试/脚本统一引用 fixture 路径 | ✅ | `test/e2e/source-workflow.spec.ts:33`, `test/acceptance/v4-full-usability.contract.test.ts:10`, `scripts/browser-workflow-check.mjs:9` |
| acceptance contract 检查 fixture 存在 | ✅ | `test/acceptance/v4-full-usability.contract.test.ts:113-118` |
| acceptance contract 检查模板字段 | ✅ | `test/acceptance/v4-full-usability.contract.test.ts:120-133` |
| README 补全 onboarding | ✅ | `README.md:24-58`, `README.md:80-88` |
| ROADMAP 改为 pointer | ✅ | `ROADMAP.md:3-17` |
| `verify:full` 与 credentials 口径一致 | ❌ | `package.json:22,28` vs `README.md:54-58`, `ROADMAP.md:8-11` |

---

## Final assessment

- **G-02：70% 收口，仍有 blocker。**
  - fixture 与文档/测试引用已对齐。
  - acceptance contract 已显著增强。
  - 但 `verify:full` 与 credentials 描述不一致，必须修正后才能算真正收口。

- **G-10：70% 收口，仍有 blocker。**
  - README/ROADMAP 已大幅改善。
  - verify 入口已集中。
  - 但 `verify:full` 的真实行为与文档分层冲突，影响新人按文档复现完整验证。

- **Residual risk：**
  - 归档文档中的历史路径表述应保留，不应强行统一。
  - `test:acceptance` 命令名本身仍有语义歧义，建议后续拆入口或补文档说明。
