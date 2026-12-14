# G-09 Review Handoff

## Scope
只审查 G-09：external swarm golden fixtures / artifact contract 的最小一致性修复。

## Reviewer checklist
1. `fixtures/external-swarm/` 下是否真实新增了共享 golden fixtures
2. external swarm 的 HTTP / MCP / CLI tests 是否开始消费这些 fixture，而不是继续只靠内联 request/assertion
3. `test/acceptance/v4-full-usability.contract.test.ts` 是否补了 fixture existence 的硬校验
4. `docs/architecture/external-swarm-api.md` 是否已下调到当前真实最小 artifact 集
5. 是否仍然保持 frozen response fields、MCP tool names、idempotency 行为不变
6. 是否误扩展到 memory/global/external 或 simulation/logs 的新落盘实现

## Reviewer outputs
- blockers
- non-blockers
- residual risks
- 是否建议将 G-09 视为收口并进入更大缺口处理
