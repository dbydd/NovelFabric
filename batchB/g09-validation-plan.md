# G-09 Validation Plan

## Target
验证 external swarm golden fixtures / artifact contract 的最小收口是否完成。

## Reviewer focus
1. 共享 fixture 是否真实落地到 `fixtures/external-swarm/`
2. `test/external-swarm/index.test.ts`、`test/web/bridge-plugin.test.ts`、`test/cli/external-swarm.test.ts` 是否消费这些 fixture，而不是继续只靠内联 request/assertion
3. `test/acceptance/v4-full-usability.contract.test.ts` 是否增加 fixture existence 的最低硬校验
4. `docs/architecture/external-swarm-api.md` 是否已下调到当前真实最小 artifact 集，不再承诺 `memory/global/external/...` 与 `simulation/logs/...`
5. 是否保持 frozen response fields / MCP tool names / idempotency 行为不变

## Verifier commands
- `npm run typecheck`
- `npm test -- test/external-swarm/index.test.ts test/web/bridge-plugin.test.ts test/cli/external-swarm.test.ts test/acceptance/v4-full-usability.contract.test.ts`
- 如改了文档/fixture：
  - `npx prettier --check docs/architecture/external-swarm-api.md fixtures/external-swarm/*.json test/external-swarm/index.test.ts test/web/bridge-plugin.test.ts test/cli/external-swarm.test.ts test/acceptance/v4-full-usability.contract.test.ts`

## Acceptance threshold
- fixture 存在
- targeted tests 通过
- 文档不再高估当前 artifact 集
- 无冻结兼容面破坏
