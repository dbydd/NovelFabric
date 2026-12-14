# G-07 Review Handoff

## Scope
只审查 G-07：runtime materialize / model-role skeleton 的最小一致性修复。

## Reviewer checklist
1. `runtime materialize` 是否真的写出最小 model-role skeleton，而不只是文档上声称如此
2. workflow role 是否固定到 `generic-writer`，acceptance role 是否固定到 `flash-vibe`
3. 是否仍然没有写真实 credentials / provider secrets
4. 是否仍然保持 `allowGlobalPiConfig: false` 与现有 runtime policy 边界
5. README / docs/qa / STATE / runtime command 描述是否与实际行为一致
6. 是否误扩展到 G-08 / G-09 或其它更大设计面

## Reviewer outputs
- blockers
- non-blockers
- residual risks
- 是否建议将 G-07 视为收口并进入 G-09
