# workflow pi-step context-pack audit

## Review
- Correct:
  - 当前仓库里，`simulation.context-pack` 的真实产物路径是 `simulation/context-packs/<session>/<agent>.json`，不是 `simulation/context-packs/.../contextPack.json`。证据：`src/workflow/index.ts:1480-1497` 明确把 workflow 阶段产物写到 `simulation/context-packs/${sessionId}/${roleAgent}.json`；`src/simulation/index.ts:279-328` 的默认输出路径也是同一个 `.json` 形式。
  - workflow 的 pi-task 包装层会把上述 workspace context pack **复制**进任务包内部 `.novelfabric/tasks/<taskId>/context-pack.json`，因此 agent task 内部存在的 `context-pack.json` 是 task package 文件，不是 `simulation/context-packs/.../contextPack.json`。证据：`src/agent-runtime/tasks.ts:259-260` 读取 `contextPackPath`，`src/agent-runtime/tasks.ts:331-335` 写入 task package 的 `context-pack.json`，而 `src/agent-runtime/tasks.ts:1306-1316` 定义了 task package 文件名就是 `context-pack.json`。
  - `swarm.task.create` 的 workflow wrapper 会把 `simulation.context-pack` 阶段产物作为 **显式固定路径** 传给 agent task，并在 schema / instruction 里要求 `citations` 包含该确切 workspace path。证据：`src/workflow/index.ts:1509-1546` 先从 artifacts 里取 `simulation-context-pack`，再传给 `createAndRunWorkflowAgentTask`；`src/workflow/index.ts:2308-2339` 和 `2430-2454` 要求输出引用这个确切路径。
  - 我在当前工作树复跑目标用例，未复现“缺少 `simulation/context-packs/.../contextPack.json`”错误；当前 focused test 通过。证据：执行 `npm test -- test/workflow/index.test.ts -t "executes generated simulation context through a workflow pi-task stage"`，输出为 `1 passed | 15 skipped`，总耗时约 `72.19s`。

- Blocker:
  - 现象本身在**当前代码**里更像是“旧路径契约/提示词漂移”而不是“当前 simulation context-pack 没有被物化”。我全仓检索 `contextPack.json` / `simulation/context-packs/.*/contextPack.json` 没有命中真实代码引用，说明报错中的路径形状并不符合当前实现。结合 `batchD/lint-c2-legacy-cleanup-result.md:33` 的残留记录，这更像某次 real-LLM 运行使用了过时路径认知，或者当时工作树尚未包含当前这套路径收敛逻辑，而不是现在这棵树仍稳定存在的 deterministic 缺陷。

- Note:
  - `src/swarm/index.ts:187-196` 的 task payload 仍带有 `contextPackHint`，并明确写着“`Build and use the simulation context-pack before drafting`”。这和 workflow wrapper 已经提供固定 `contextPackPath` 的现实存在轻微张力：
    - workflow 侧语义是“**使用当前已生成的 context pack**”；
    - swarm task 侧文案却鼓励“**自己再 build 一次**”。
    这正是最可能诱发 real-LLM 路径漂移的地方：模型可能去猜测/重建另一份 context pack 路径，而不是忠实引用 workflow 已传入的那个路径。
  - 目标测试本身不是明显坏夹具：`test/workflow/index.test.ts:614-710` 会真实创建 session、跑 `simulation.context-pack`、读取 artifact 内容并继续进入 `swarm.task.create`；当前 focused 复跑已通过，说明该夹具在当前树上是自洽的。
  - `test/workflow/index.test.ts:671-676` 已经把 `swarm.task.create` 放进 real-LLM retry wrapper，说明这条路径本来就承认外部模型波动；但这次提到的缺失路径并不是典型 provider timeout / 429 / schema 波动，而更像路径 contract drift。
  - `plan.md` 在当前仓库不存在（`ENOENT`）；我已读取 `progress.md`，其中没有与本问题直接冲突的新约束。

## Judgment

### 1) 这是现有真实缺陷、测试夹具问题，还是 real-LLM 路径波动？
结论：**优先判断为“路径契约漂移引发的 real-LLM 执行波动”，不是当前 `simulation.context-pack` 物化缺失，也不是当前 focused test 的夹具错误。**

更细分地说：
- **不是当前 deterministic materialization 缺陷**：当前代码确实会产出 `simulation/context-packs/<session>/<agent>.json`，并且 focused test 已成功消费它。
- **不是当前测试夹具主因**：当前 focused test 在本地通过，说明夹具与当前实现契约一致。
- **更像 real-LLM 路径契约波动**：报错路径 `simulation/context-packs/.../contextPack.json` 不存在于当前代码契约中，说明更可能是模型/旧提示/旧工作树状态把“task package 内的 `context-pack.json`”和“workspace 下的 simulation context pack”混成了一条错误路径。

### 2) 最小修复应落在哪个文件？
结论：**首选落在 `src/swarm/index.ts`，而不是 `src/simulation/index.ts`。**

理由：
- `src/simulation/index.ts` 的物化路径已经自洽，且当前测试已证明它能生成可读内容（`src/simulation/index.ts:279-328`，`test/workflow/index.test.ts:641-660`）。
- 真正容易误导模型的是 `src/swarm/index.ts:187-196`：这里把任务描述成“先 build simulation context-pack 再写 proposal”，并提供 `contextPackHint`；这与 workflow 已提供固定 `contextPackPath` 的事实不完全一致。
- 如果只能做一个最小修复，最小 blast radius 是**收紧 swarm task contract**：明确“使用 workflow 已提供的 context pack 路径，不要重建/猜测另一份 `contextPack.json`”。
- 若需要次选位置，则是 `src/workflow/index.ts:1528-1546,2308-2339`，用于进一步把 prompt/schema 写死为“仅接受传入 path，不接受自建 path”；但第一落点仍应是 `src/swarm/index.ts` 的任务定义文案。

### 3) 是否应先做 path contract fix、artifact materialization fix、还是 test stabilization？
结论：**先做 path contract fix。**

优先级排序：
1. **path contract fix（应先做）**
   - 因为当前问题的指纹是“错误路径形状”，不是“文件没有被生成”。
   - 重点是消除 `src/swarm/index.ts` 中“自己 build context-pack”的歧义，和 workflow 侧“必须引用既有 path”的契约对齐。
2. **artifact materialization fix（当前不应先做）**
   - 证据不足。当前 `simulation.context-pack` 产物可成功生成、可读、可被 workflow artifact 记录，focused test 已证明这一点。
3. **test stabilization（当前不应先做）**
   - 当前 focused test 已通过；仅加重试/放宽断言会掩盖真正的路径契约歧义。
   - 若后续 full-suite 仍偶发该错误，test 层最多只应补一个针对路径 contract 的断言，不能把它当主要修复面。

## Evidence run
- `npm test -- test/workflow/index.test.ts -t "executes generated simulation context through a workflow pi-task stage"`
  - 结果：`1 passed | 15 skipped (16)`
- 仓内检索：`contextPack.json` / `simulation/context-packs/.*/contextPack.json`
  - 结果：无当前代码命中；只在 task package 文件名 `context-pack.json` 相关实现与历史审计文档中出现。

## Bottom line
- 当前树上，这不是一个“simulation context-pack 没生成”的稳定真实缺陷。
- 它更像一个**已经部分收敛、但仍可能被 real-LLM 提示歧义触发的路径契约问题**。
- **最小修复首选 `src/swarm/index.ts` 的 task contract/path wording 收紧；策略上先做 path contract fix，不先做 artifact materialization，也不先做 test stabilization。**
