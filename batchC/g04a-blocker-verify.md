# G-04a blocker fix 只读复核

## 结论

**可接受，前提是把范围严格限定为：`G-04a blocker fix` 已修复并通过当前最小验证链；不等于 G-04 全量收口。**

本次只读复核结论：
- 之前在 `batchC/g04a-review.md` 中指出的 blocker（`actor` 可伪装成其他 `agent` 读取其私有 memory）在当前工作树上已被修复。
- 指定的三条验证命令全部通过。
- 当前最小包已经具备进入下一步的条件。

---

## 本次执行命令与结果

### 1) `npm run typecheck`

命令：

```bash
npm run typecheck
```

输出：

```text
> novelfabric@0.1.0 typecheck
> tsc -p tsconfig.json --noEmit
```

结果：**通过**

---

### 2) `npm test -- test/simulation/index.test.ts`

命令：

```bash
npm test -- test/simulation/index.test.ts
```

输出：

```text
> novelfabric@0.1.0 test
> vitest run --passWithNoTests test/simulation/index.test.ts


 RUN  v4.1.8 /Users/dbydd/vibe-agent-working-dir/git-projects/NovelFabric


 Test Files  1 passed (1)
      Tests  7 passed (7)
   Start at  18:56:07
   Duration  260ms (transform 39ms, setup 0ms, import 58ms, tests 144ms, environment 0ms)
```

结果：**通过**

---

### 3) `npx prettier --check src/simulation/index.ts test/simulation/index.test.ts`

命令：

```bash
npx prettier --check src/simulation/index.ts test/simulation/index.test.ts
```

输出：

```text
Checking formatting...
All matched files use Prettier code style!
```

结果：**通过**

---

## blocker 是否已修复

### 之前的 blocker

`batchC/g04a-review.md` 记录的 blocker 是：
- `buildSimulationContextPack(...)` 之前只校验 `actor` 拥有 `simulation.append_turn`，但没有约束 `actor` 与目标 `agent` 的绑定关系；
- 因此像 `role_agent` 这种只有 `simulation.append_turn` 的 actor，也可能通过传入 `agent=kp` 读取 `memory/agents/kp/**`。

相关旧风险证据在审查文档里已经写明：
- `fixtures/workspaces/valid-basic/.novelfabric/capabilities.toml` 中，`role_agent` 确实拥有 `simulation.append_turn`，但不应天然读取 `kp` 私有记忆。

### 当前工作树中的修复证据

当前 `src/simulation/index.ts` 已新增显式授权门：
- `buildSimulationContextPack(...)` 中在归一化 `agent` 后调用 `requireActorAgentContextPackAuthorization(...)`；证据点：`src/simulation/index.ts:252`。
- `requireActorAgentContextPackAuthorization(...)` 的规则是：
  - 若 `actor === agent`，允许；
  - 若不相等，则必须拥有显式 capability：`simulation.context_pack_as_agent.<agent>`；
  - 否则抛出 `capability_denied`。
  - 证据点：`src/simulation/index.ts:463` 起。

这正好对上了上一次审查里指出的权限缺口。

---

## 测试覆盖是否对准 blocker

当前 `test/simulation/index.test.ts` 已补上与 blocker 直接对应的三类测试：

1. **own-agent success**
   - `actor=kp`、`agent=kp` 时允许构建 context-pack。

2. **unauthorized cross-agent denial**
   - `actor=role_agent`、`agent=kp` 时应拒绝；
   - 断言返回 `capability_denied`，并且错误信息包含 `simulation.context_pack_as_agent.kp`；
   - 同时断言目标 pack 文件未生成。
   - 证据点：`test/simulation/index.test.ts:440-453`。

3. **explicit cross-agent override**
   - 当为 actor 显式追加 `simulation.context_pack_as_agent.kp` 后，可以合法读取 `kp` 的 agent memory。

此外，原有最小 G-04a 验证仍在：
- context-pack 包含 `currentTimeline`、`recentSessionEvidence`、`knowledgeEvidence`、`authorizedMemoryEvidence`、`relevantEntities`、`latestTurns`；
- 未授权的 `memory/agents/characters/private-note.md` 不会混入 `kp` pack。

因此，本次不是只“加了个判断”，而是把 **blocker 场景本身** 转成了测试用例。

---

## 对 G-04a 当前最小包的判断

### 可接受的原因

1. **blocker 已被当前实现直接封住**
   - 权限模型从“只有 append_turn 即可为任意 agent 取包”改成了“仅 own-agent 自动允许，跨 agent 必须显式 capability”。

2. **验证链全绿**
   - `npm run typecheck` 通过；
   - 定向 simulation 测试通过，且当前为 **7/7**；
   - Prettier 检查通过。

3. **改动面仍然足够小**
   - 本次 blocker fix 仍集中在：
     - `src/simulation/index.ts`
     - `test/simulation/index.test.ts`
   - 与 `batchC/g04a-blocker-fix-result.md` 的说明一致。

### 仍需保留的边界说明

虽然本次最小包可接受，但仍不应把它表述成 G-04 全量完成，因为：
- 这里修复的是 **simulation context-pack 的 actor↔agent 权限边界**；
- cross-agent override 目前仍是 capability-name 级别规则；
- 其它未来若新增“按 agent 物化上下文包”的入口，也必须复用同样的授权模式；
- 更完整的 StoryRAG / 更细粒度授权模型 / 后续 ReportAgent 收口，不在这次 blocker fix 的通过范围内。

---

## 最终判定

- **G-04a blocker fix：可接受**
- **G-04a 最小包：当前可继续向后推进**
- **G-04 全量收口：仍不能据此宣称完成**

更准确地说：

> 当前工作树上的 G-04a blocker 已修复，且修复有实现证据、回归测试证据与格式/类型检查证据支撑；作为 blocker fix 的最小包，已经达到可接受状态。

---

## 本次只读复核范围说明

- 未修改 `src/` / `test/` 代码文件
- 仅读取现有工作树、运行指定命令并写出本报告
- 报告路径：`batchC/g04a-blocker-verify.md`
