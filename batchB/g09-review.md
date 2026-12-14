## Review
- Correct: `fixtures/external-swarm/` 已真实落地 5 个共享 golden fixtures（request/response/mcp-infer/require-context/tool-list）；target tests 直接读取这些文件：`test/external-swarm/index.test.ts:43-49,111-113`，`test/web/bridge-plugin.test.ts:66-70,204-205,222-233,288-289`，`test/cli/external-swarm.test.ts:52-53`。
- Correct: `test/acceptance/v4-full-usability.contract.test.ts:123-133` 已加入 fixture existence 硬校验，能防止 golden 输入静默丢失。
- Correct: `docs/architecture/external-swarm-api.md:125-145,170-182` 已下调到当前真实最小 artifact 集，并明确不再承诺 `memory/global/external/...` 或 `simulation/logs/...`。
- Correct: frozen 兼容面保持不变；`src/web/bridge-plugin.ts:834-904` 仍是 `external_swarm_infer / external_swarm_require_context / external_swarm_get`，`src/external-swarm/index.ts:158-166,233-260` 仍按 `client_request_id` 复用既有 manifest/response，未见 idempotency 语义破坏。
- Correct: `src/external-swarm/index.ts:171-230` 只写 `external/...`、`simulation/sessions/...`、`simulation/swarm/...`、manifest/report/context/role-reasoning/items；未发现新增 `memory/global/external` 或 `simulation/logs` 落盘实现。
- Fixed: 无（只读审查）。
- Blocker: 无。
- Note: `hermes-market-impact.mcp-infer.json` 目前只在 acceptance 存在性检查中被引用，尚未在 active REST/MCP round-trip 断言中直接消费；若要更强冻结 JSON-RPC envelope，可补一条显式测试。
- Verdict: 建议将 G-09 视为收口。

Validation:
- `npm run typecheck` ✅
- `npm test -- test/external-swarm/index.test.ts test/web/bridge-plugin.test.ts test/cli/external-swarm.test.ts test/acceptance/v4-full-usability.contract.test.ts` ✅（4 files / 66 tests passed）
- `npx prettier --check docs/architecture/external-swarm-api.md fixtures/external-swarm/*.json test/external-swarm/index.test.ts test/web/bridge-plugin.test.ts test/cli/external-swarm.test.ts test/acceptance/v4-full-usability.contract.test.ts` ✅
