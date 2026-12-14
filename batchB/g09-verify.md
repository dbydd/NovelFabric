# G-09 验证结果

## 结论

G-09 **可接受**。

依据：
- external swarm 共享 golden fixtures 已真实存在于 `fixtures/external-swarm/`
- 目标测试文件已消费这些 fixtures，而不是只靠内联 request/assertion
- `test/acceptance/v4-full-usability.contract.test.ts` 已加入 fixture existence 硬校验
- `docs/architecture/external-swarm-api.md` 已下调到当前真实最小 artifact 集，不再承诺 `memory/global/external/...` 与 `simulation/logs/...`
- `npm run typecheck`、目标 `npm test`、`prettier --check` 全部通过
- 冻结兼容面（response fields / MCP tool names / `client_request_id` idempotency）在目标测试中保持不变

## 文档与代码只读核查

### 1. fixture 是否真实落地

`fixtures/external-swarm/` 下存在：
- `hermes-market-impact.mcp-infer.json`
- `hermes-market-impact.request.json`
- `hermes-market-impact.require-context.json`
- `hermes-market-impact.response.json`
- `mcp-tools-list.json`

### 2. 测试是否消费共享 fixture

已确认以下文件直接读取 `fixtures/external-swarm/`：
- `test/external-swarm/index.test.ts`
  - 使用 `loadFixtureJson()` 读取 request / response fixture
- `test/web/bridge-plugin.test.ts`
  - 使用 `loadExternalSwarmFixture()` 读取 request / response / tools-list fixture
- `test/cli/external-swarm.test.ts`
  - 使用 `loadFixtureJson()` 读取 require-context fixture
- `test/acceptance/v4-full-usability.contract.test.ts`
  - 通过 `EXTERNAL_SWARM_FIXTURE_FILES` 强制检查 fixture 存在

### 3. acceptance contract 最低硬校验

`test/acceptance/v4-full-usability.contract.test.ts` 包含：
- `requires shared external swarm golden fixtures for contract coverage`
- 对 5 个 external swarm fixture 文件逐一 `existsSync(...) === true` 校验

### 4. 文档是否下调到真实最小 artifact 集

`docs/architecture/external-swarm-api.md` 当前描述的最小 artifact 集为：
- `external/inferences/<inference-id>.json`
- `projects/external-*/external/context/...`
- `projects/external-*/external/items/...`
- `projects/external-*/external/inferences/...`
- `projects/external-*/external/reports/...`
- `projects/external-*/external/role-reasoning/...`
- `projects/external-*/simulation/sessions/...`
- `projects/external-*/simulation/swarm/.../round-0001.json`

并明确声明：
- **不**承诺 `memory/global/external/<inference-id>/entries/*.md`
- **不**承诺 `simulation/logs/<session-id>.md`

### 5. 冻结兼容面是否保持

从测试内容可见，以下兼容面被直接覆盖：
- HTTP `POST /api/external/swarm-inferences`
- HTTP `GET /api/external/swarm-inferences/{inference_id}`
- MCP `tools/list`
- MCP `external_swarm_infer`
- MCP `external_swarm_get`
- `client_request_id` 幂等复用行为
- `artifact_paths.context` / `artifact_paths.role_reasoning` / `role_reasoning` / `context_requirements` 等冻结字段

## 执行命令与结果

### 1. Typecheck

命令：
```bash
npm run typecheck
```

结果：
```text
> novelfabric@0.1.0 typecheck
> tsc -p tsconfig.json --noEmit
```

结论：**通过**

### 2. Targeted tests

命令：
```bash
npm test -- test/external-swarm/index.test.ts test/web/bridge-plugin.test.ts test/cli/external-swarm.test.ts test/acceptance/v4-full-usability.contract.test.ts
```

结果：
```text
Test Files  4 passed (4)
Tests  66 passed (66)
Duration  3.03s
```

结论：**通过**

### 3. Prettier check

命令：
```bash
npx prettier --check docs/architecture/external-swarm-api.md test/external-swarm/index.test.ts test/web/bridge-plugin.test.ts test/cli/external-swarm.test.ts test/acceptance/v4-full-usability.contract.test.ts fixtures/external-swarm/*.json
```

结果：
```text
Checking formatting...
All matched files use Prettier code style!
```

结论：**通过**

## 风险与备注

- 本次为按计划执行的只读验证；未做额外全量回归，仅覆盖 G-09 指定命令与 reviewer focus。
- 从当前证据看，G-09 的目标收口已满足，未发现冻结兼容面破坏信号。
