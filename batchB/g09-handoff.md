# G-09 Implementation Handoff

## Goal
修复 Batch B 的 G-09：external swarm golden fixtures / artifact contract。

## Scope
只做最小一致性修复：

1. 新增共享 external swarm fixture
   - `fixtures/external-swarm/hermes-market-impact.request.json`
   - `fixtures/external-swarm/hermes-market-impact.response.json`
   - `fixtures/external-swarm/hermes-market-impact.mcp-infer.json`
   - `fixtures/external-swarm/hermes-market-impact.require-context.json`
   - 可选：`fixtures/external-swarm/mcp-tools-list.json`
2. 让现有 external swarm HTTP / MCP / CLI tests 尽量消费这些 fixture
3. 补 acceptance/contract 对这些 fixture existence 的最低硬校验
4. 下调 `docs/architecture/external-swarm-api.md` 中高于当前实现的 artifact 承诺，使其与真实最小 artifact 集一致

## Must not do
- 不要补 memory/global/external 或 simulation/logs 的新落盘实现
- 不要改 external swarm 的冻结 response 字段名、artifact_paths 语义、MCP tool names、idempotency 行为
- 不要扩展到 G-07 或更大 story systems 设计

## Current implementation facts
当前 external swarm 真实最小 artifact 集包括：
- input items
- context
- role reasoning
- swarm rounds
- session
- report
- project manifest
- global manifest

当前文档高估了：
- `memory/global/external/<inference-id>/entries/*.md`
- `simulation/logs/<session-id>.md`

## Required validation
- `npm run typecheck`
- `npm test -- test/external-swarm/index.test.ts test/web/bridge-plugin.test.ts test/cli/external-swarm.test.ts test/acceptance/v4-full-usability.contract.test.ts`
- 如改了文档/fixture，补 targeted prettier check

## Acceptance notes
- 优先补 fixture/test，再下调文档
- 如果 response 里有动态值，不要求 response golden 完全字节级一致；可以做 shape + selected-value normalization
- 目标是“冻结兼容面有共享 golden 证据”，不是重做整个 external swarm runtime
