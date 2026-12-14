# G-01 follow-up after final audit

## 最新已验证状态（以 2026-06-16 最新复验为准）
- `npm run typecheck`：PASS
- `npm test -- test/workflow/index.test.ts`：PASS（16/16）
- `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts`：PASS

## 这意味着什么
G-01 **已经离开“修红测/修门禁”阶段**。不要再继续按 flaky/timeout 修补或旧 Route A 大包来组织后续工作。

## 旧叙事中已经过时的部分
以下表述不应再作为下一轮组织依据：
1. “G-01 当前代码侧仍不稳定，需要先继续修 focused workflow tests” —— 过时。
2. “writing 正向 closeout 仍依赖手工补 `cards/*` / manifest” —— 对当前正向主路径已不再成立；当前正向 writing 主路径已改成真实 workflow 链，并接受 active gap 尚未关闭的当前真相。
3. “`materializeWorkflowCloseoutArtifacts()` 仍是当前主 blocker” —— 需以当前代码事实复核后再说，不应继续机械沿用旧文案。

## 当前仍未 closeout 的剩余问题（应作为后续组织起点）
### 1. closeout 语义 / ownership boundary 仍未完成
即使代码侧 tests 已绿，仓内正式口径仍是：
- active gap open
- acceptance report = PARTIAL
- not closed

后续若继续推进，必须回答：
- canonical resource filling 现在到底哪些资源已由真实 workflow 自产出，哪些仍只是“允许为空的当前真相”；
- 这些资源的所有权边界是否满足 gap 文档要求；
- 哪些 remaining blocker 需要通过代码改动，哪些只需要证据归档。

### 2. evidence realism 仍未达到 closeout 级别
Route B 已把“code-green-but-not-closed”状态正式落盘，但并没有把结果提升为 PASS closeout evidence。当前 acceptance report 仍是：
- `PARTIAL`
- 多个 runtime/browser/artifact 字段是 `N/A (not produced in this closeout status pass)`

### 3. QA / contract / gap 文案仍应继续保持 open
当前正确口径不是“G-01 已关账”，而是：
- 代码侧稳定性门禁已绿；
- 但 semantic closeout / evidence closeout 仍未完成。

## 下一步建议（新的、准确的 follow-up）
不要继续沿用旧 Route A。后续应新开一个更准确的 follow-up，只回答这一个问题：

> **在代码侧门禁已绿的前提下，G-01 距离真正 closeout 还缺哪些“不可替代”的 semantic/evidence 条件？**

建议拆成两个可选方向，二选一：

### Follow-up X：closeout semantics audit
只读审查当前代码与测试，明确：
- 哪些 canonical resources 现在已被真实 workflow 覆盖；
- 哪些仍被明确允许为空；
- 这是否满足/不满足 `docs/architecture/v4-canonical-resource-materialization-gap.md` 的现行标准；
- 给出一份新的、基于当前代码事实的 blocker 列表，替换旧 Route A 叙事。

### Follow-up Y：closeout evidence upgrade
在不声称 closed 的前提下，补一轮更强的 acceptance evidence：
- 真实 workflow job id
- artifact paths / hashes
- audit / trace
- 若能取得 browser evidence，则补 browser trace
- 用这些新鲜证据把 acceptance report 从“只有状态说明的 PARTIAL”推进到“有真实 run evidence 的 PARTIAL”

## 当前 thread-goal 视角建议
从“作为组织者推进 turn1 gaps 收口”的目标看：
- 本轮组织修复阶段已经完成了从红测/门禁修复到状态收敛、Route B 落盘、最终审计校正的工作；
- 后续若继续推进，不应再重复修测试，而应转入 **新的 follow-up（语义审计或证据升级）**。
