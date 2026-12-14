# G-04a 最小第一刀只读验证

## 结论

**可接受，但仅可作为 G-04a 的“最小第一刀”进入下一步，不可视为 G-04 全量收口。**

理由：
- 本次要求的三条验证命令在当前工作树上均通过。
- `batchC/g04a-min-result.md` 声明的最小目标——把 simulation context-pack 接上 timeline / recent session evidence / knowledge evidence / authorized memory evidence，并补 deny leak 测试——与当前代码/测试表面一致。
- 但残余风险仍在：当前 memory 授权仍是最小 deterministic 路径规则，knowledge evidence 也只是最小 deterministic recall，离更完整的 StoryRAG / 显式授权模型还有差距。因此它更像 **G-04a 的可接受起点**，不是终态。

---

## 执行命令与结果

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
      Tests  4 passed (4)
   Start at  18:44:31
   Duration  434ms (transform 80ms, setup 0ms, import 109ms, tests 244ms, environment 0ms)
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

## 只读检查到的实现/测试对应关系

### `src/simulation/index.ts`
当前 `buildSimulationContextPack(...)` 已显式写入：
- `currentTimeline`
- `recentSessionEvidence`
- `knowledgeEvidence`
- `authorizedMemoryEvidence`
- `relevantEntities`
- `latestTurns`

其中：
- `knowledgeEvidence` 优先读取 `knowledge/`，为空时回退 `project.md`
- `authorizedMemoryEvidence` 当前只收集：
  - `memory/global/**`
  - `memory/agents/<agent>/**`

这与 `batchC/g04a-min-result.md` 描述一致。

### `test/simulation/index.test.ts`
当前测试覆盖到：
- context-pack 包含 `currentTimeline`
- 包含 `recentSessionEvidence.sessionManifest` 和 `recentTurns`
- 包含 `knowledgeEvidence`
- 包含 `authorizedMemoryEvidence`
- 未授权的 `memory/agents/characters/private-note.md` 不会泄漏到 `kp` 的 context-pack
- large source 的 excerpt 会被截断到上限内
- 引用缺失 source 时会报 `simulation_source_read_failed`

这说明 G-04a 所要求的 **最小 context integration + deny leak 验证** 已有直接测试证据。

---

## 是否可接受

### 判断

**可接受，前提是把它定义为：G-04a 最小包通过，不是 G-04 收口。**

### 接受依据

1. 文档顺序上，G-04a 就应先做 **StorySwarm context integration**，再做更后续的结构化输出/一致性检查/ReportAgent。
2. 当前实现已经把 simulation context-pack 从“只带基本信息”推进到“带 timeline / recent evidence / knowledge / authorized memory”的状态。
3. 当前测试不仅验证正向字段，还验证了最关键的一条负向约束：**未授权 agent memory 不泄漏**。
4. 本次要求的三条 gate 全绿，因此就当前最小第一刀而言，工程状态是干净的。

### 不足与残余风险

1. **授权模型仍偏最小化**：现在是 deterministic 路径规则，不是显式 grant 驱动的细粒度 cross-profile auth。
2. **knowledge evidence 仍偏最小化**：当前更像文件枚举 + excerpt，不是更强的 StoryRAG 查询编排与排序。
3. **G-04 后续目标未完成**：结构化 round outputs 的更完整一致性检查、ReportAgent baseline 等仍不在本次通过范围内。

---

## 最终判定

- **G-04a 当前最小包：可接受**
- **G-04 整体：尚未完成**

更准确地说：

> 这是一刀合格的最小接线实现，足以作为后续 G-04 继续推进的基线；如果有人把它宣称成 StorySwarm / ReportAgent 全面收口，则证据不足。

---

## 本次产物

- 本报告：`batchC/g04a-verify.md`

## 本次未做的事

- 未修改 `src/` 或 `test/` 下任何实现文件
- 仅执行验证命令并读取现有结果/代码