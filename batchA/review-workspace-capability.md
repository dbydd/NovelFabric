# Review: Batch A G-05 + G-06 Closure

> Review date: 2026-06-15
> Method: Read-only inspection of uncommitted diff, source code, fixture layout, and test files.

---

## G-05 — Workspace canonical layout / fixture / tests 漂移

**Status: ✅ Substantially closed**

### Correct

- **`src/workspace/layout.ts`** (l.17): `imports/normalized` 已被添加为 `required` directory entry。`simulation/active-session.txt` 已早就在 canonical layout 中（l.45）。
- **`fixtures/workspaces/valid-basic/`**：
  - `imports/normalized/.gitkeep` 存在（`git diff --stat` 中的 untracked file confirmed by `find`）
  - `simulation/active-session.txt` 存在（空文件，符合 placeholder 预期）
- **`test/workspace/doctor.test.ts`** (l.43-52): 新增 test "includes the canonical normalized import inbox and active session file" — 明确检查 `inspectWorkspace` 报告两个 entry 的 `status === "present"`。
- **`test/workspace/project.test.ts`** (l.37-40, 43-50): `initProject` 测试逐项断言：
  - `result.created` 含 `"imports/normalized"` 和 `"simulation/active-session.txt"`
  - 直接 `fs.stat` 确认 `imports/normalized` 为 directory
  - 直接 `fs.readFile` 确认 `active-session.txt` 存在且内容为空
- **`test/cli/project-workspace.test.ts`** (l.76-82, 86-90): CLI `workspace materialize` 测试同样逐项断言两者存在且布局正确。
- **`test/knowledge/index.test.ts`** (l.54-57): `listKnowledgeSources` 测试写入 `imports/normalized/chapter-01.txt` 并验证其出现在 sources 清单中，证明 knowledge 扫描已对齐该目录。
- **`valid-basic` fixture 的 `capabilities.toml`** 已包含 `knowledge.rebuild` 和 `knowledge.query`，新 materialize 出来的 workspace 同样包含这两个 capability（`workspace/project.ts` l.456-457 的 default manifest）。

### Note / Residual risk

- `active-session.txt` 在 fixture 中是空文件。这是预期行为（占位符），但任何需要非空内容的二层逻辑出现时，需要另写集成测试。
- 没有单一测试同时验证 fixture → doctor → materialize → knowledge sources 的全链路一致性。但现有的分段测试覆盖了每一层，一致性风险低。

---

## G-06 — Knowledge capability 命令面与底层写路径未完全贯通

**Status: ✅ Substantially closed**

### Correct

- **`src/knowledge/index.ts`**:
  - 新增常量 `KNOWLEDGE_REBUILD_CAPABILITY = "knowledge.rebuild"` 和 `KNOWLEDGE_QUERY_CAPABILITY = "knowledge.query"`（l.255-256）。
  - `rebuildKnowledgeIndex()` (l.333-337): 函数入口显式调用 `readCapabilityManifest()` + `requireCapability()` 检查 `knowledge.rebuild`。
  - `rebuildKnowledgeIndex()` 内每个 `writeWorkspaceFile()` 调用都传入 `authorizedCapability: KNOWLEDGE_REBUILD_CAPABILITY`（l.409）。
  - `buildContextPack()` (l.557-561): 函数入口显式调用 `readCapabilityManifest()` + `requireCapability()` 检查 `knowledge.query`。
  - `buildContextPack()` 内 `writeWorkspaceFile()` 调用传入 `authorizedCapability: KNOWLEDGE_QUERY_CAPABILITY`（l.617）。
- **`src/workspace/files.ts`**: `requireWriteCapability()` 和 `resolveWriteCapability()` (l.514-546) 支持 `authorizedCapability` parameter。如果传入了具体的 domain capability 且 actor 拥有它，就批准写入；否则回退到通用 `files.write` / `project.manage` 检查。这使得 knowledge 写路径做到了 domain-first 授权，而非仅依赖通用写权限。
- **`test/knowledge/index.test.ts`** (service layer):
  - "denies knowledge rebuild without knowledge.rebuild"（l.133-142）: 只给 `[project.manage, files.write]`，expect `capability_denied`。
  - "allows knowledge rebuild with the domain capability only"（l.145-155）: 只给 `[knowledge.rebuild]`，expect 5 次写、全在 `knowledge/` 下。
  - "denies context-pack build without knowledge.query"（l.157-172）: 只给 `[project.manage, files.write]`，expect `capability_denied`。
  - "allows context-pack build with the domain capability only"（l.206-217）: 只给 `[knowledge.query]`，expect 成功且 `citationCount > 0`。
- **`test/cli/knowledge-recall-context-pack.test.ts`** (CLI layer):
  - "surfaces capability_denied when context-pack build lacks knowledge.query"（l.162-185）: 通过 `runRegisteredCommand` 验证 CLI 命令拒绝时的错误码。

### Note / Residual risk

- **CLI 层 `knowledge rebuild` 的 deny 测试缺失**：`knowledge rebuild` 的 service-level deny 在 `test/knowledge/index.test.ts` 已验证，但 CLI command dispatch（`src/commands/knowledge.ts` → `rebuildKnowledgeIndex`）缺乏一个类似的集成测试。由于 capability 检查发生在共享的服务函数内，这个风险较低 —— CLI 不会绕过它。但如果后续人为修改 CLI handler 传递不同的 actor 值，不会像共享函数那样被单元测试直接覆盖。Non-blocker。
- **`recallKnowledge()` 不做 capability 检查**：`recall quick/panorama/insight` 是纯读操作，且原 gap 描述（G-06）只要求 `rebuild` / `query` 写路径接入权限，不要求读路径。consistent design，不视为问题。

---

## Overall verdict

| Gap | Status | Blocker | Residual risk |
|-----|--------|---------|---------------|
| G-05 | ✅ 已收口 | None | 无单一全链路一致性测试（低风险） |
| G-06 | ✅ 已收口 | None | CLI 层 `knowledge rebuild` deny 测试缺失（低风险） |

**Batch A 的 G-05 + G-06 在当前未提交改动中已实质收口。** 两个 gap 的 canonical layout 对齐、fixture 同步、doctor/project/CLI 测试覆盖、knowledge capability 入口+写入检查都已到位。留有两个低风险的 residual 项，但不影响继续按 Batch B 推进。