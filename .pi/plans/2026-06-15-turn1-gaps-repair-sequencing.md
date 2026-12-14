---
title: "turn1-gaps-repair-sequencing"
status: draft
created: "2026-06-15T06:04:52.181Z"
type: fix
---

## Goal
按最快且依赖合理的顺序修复 `docs/reviews/turn1_gaps.md` 中可快速收口的问题；组织者本人不直接写代码，全部通过 subagents 完成。

## Batch A — 快速漂移修复（优先）
1. G-02 acceptance/fixture/QA contract
   - 恢复或替换 `test_novel.txt`
   - 统一 README / QA / spec / test 引用
   - 补 acceptance contract 对关键 fixture/资产存在性的检查
2. G-05 workspace canonical layout / fixture / tests 漂移
   - 对齐 `simulation/active-session.txt`
   - 对齐 `imports/normalized` 的 canonical 定义或移除扫描依赖
3. G-06 knowledge capability wiring
   - 让 knowledge 写路径显式消费 domain capability
   - 补 capability allow/deny 测试
4. G-10 onboarding/docs/verify 入口
   - README / ROADMAP 口径收束
   - prerequisites / quick verify / full verify / credentials-required 分层

## Batch B — 中等复杂度
5. G-07 runtime materialize / model roles skeleton
6. G-08 metadata-only extensions 与 host-injected tools 边界澄清
7. G-09 external swarm golden fixtures / artifact 契约

## Batch C — 较大缺口
8. G-03 recall 权限/redaction/cross-profile gating
9. G-04 Story systems 主题簇（先拆项再修）

## Orchestration strategy
- 先并行做只读 planning/review fanout，拆成可并行的 patch cluster。
- 若 active worktree 不干净，则避免并行 writer；改为：并行 planners -> 单 writer 批量落地 -> 并行 reviewers/verifiers。
- 若后续需要真正并行写入，先清理/隔离工作树后使用 worktree 模式。

## Validation
- 每批至少要求：相关单测/契约测试 + `npm run typecheck` + `npm run test` 中的聚焦命令。
- Batch A 完成后应至少重新检查：fixture 存在、README/ROADMAP/QA contract 对齐、knowledge capability tests、workspace fixture/doctor tests。

## ⏸️ Pause points
- Batch A 结束后复核是否继续 Batch B。
- G-03 / G-04 前必须重新评估设计风险。