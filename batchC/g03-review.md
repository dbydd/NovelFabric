## Review

**Overall verdict:** 通过（G-03 最小安全修复满足 1-4 点，且补丁范围收敛）

### Correct
- `src/memory/service.ts:126-170` 已把 `recallMemory` 改为基于 capability manifest 做 profile-aware recall：默认只扫 `memory/global/**`，并且只有 `actor === profile` 或显式具备 `memory.read_profile:<profile>` 时，才会纳入目标 profile 的 `memory/agents/<profile>.md`。
- `src/memory/service.ts:304-331` 已移除 `memory/branches` / `memory/chapters` 的默认 recall 面，符合“默认只读 own + shared”的目标。
- `src/memory/service.ts:21-28` 与 `src/memory/service.ts:158-170` 已稳定暴露 `deniedCount` / `redactedCount`，满足过滤统计可见性。
- `src/commands/memory.ts:29-40` 仍然直接透传 service 返回值到 JSON，新增统计字段会出现在 CLI 输出中。
- `test/memory/service.test.ts:67-148` 覆盖了三条关键路径：默认 own+shared、无 `memory.read_profile:other` 时跨 profile 被过滤、显式授权后可跨 profile 读取。
- 本次补丁的 `git diff --name-only` 仅包含 `src/memory/service.ts` 与 `test/memory/service.test.ts`，没有扩展到 G-04 / G-01 相关文件。

### Blocker
- 无。就这次 G-03 最小修复而言，没有发现阻塞性问题。

### Non-blockers
- `deniedCount` / `redactedCount` 目前是粗粒度的过滤统计（基本按“目标 profile 被整体过滤一次”计数），不是按文件数或命中条目数细分；这与本次最小修复匹配，但后续如果扩展更多 memory 域，统计语义需要统一。
- 当前结果仍以 `path/score/range/hash` 为主，未把 `memory_layer`、`owner/profile` 等更完整的 source metadata 追加到 hit 级 payload；这不影响本次门槛，但和架构文档中的更完整输出契约还有距离。

### Residual risks
- `docs/reviews/turn1_gaps.md:134-156` 与 `docs/architecture/novelfabric_v2backend_workspace_style_backend.md:705-708` 要求的更完整 recall 约束，除了 counts 之外还包含 source metadata / redaction 语义；当前实现已经把最关键的权限边界收紧，但还没补齐所有元数据字段。
- 工作树本身还有一批与本次补丁无关的既有修改；它们不属于这次 G-03 diff，但会让整体 `git status` 显得很脏，后续复核时要继续只看本次 patch 范围。