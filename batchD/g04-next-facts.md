# G-04 后续切分事实清单（post-G-04b refresh）

只基于以下材料整理：

- `batchB/post-batchB-triage.md`
- `batchC/g04a-blocker-review.md`
- `docs/reviews/turn1_gaps.md`
- `batchD/g04-post-baseline-audit.md`
- `batchD/g04-post-baseline-facts.md`

## 直接相关事实（10 条）

1. **G-04 仍是当前主开放项，但真实范围已在 G-04b 后继续收窄。**
   旧口径里，`docs/reviews/turn1_gaps.md` 把 G-04 写成 **broader StorySwarm context completeness / ReportAgent evidence gap**；但 `batchD/g04-post-baseline-audit.md` 已明确指出：在 G-04b 完成后，这个表述已经落后于真实状态。
   - 来源：`docs/reviews/turn1_gaps.md`；`batchD/g04-post-baseline-audit.md`

2. **G-04a 已完成，而且不应再混入当前主阻塞叙事。**
   `batchC/g04a-blocker-review.md` 已确认 actor→agent 越权读取 blocker 被修复；当前不应再把它作为 G-04 的主问题重复描述。
   - 来源：`batchC/g04a-blocker-review.md`

3. **G-04b 已完成，而且不应再把“context completeness baseline 缺失”写成当前主 blocker。**
   `batchD/g04-post-baseline-audit.md` 与 `batchD/g04-post-baseline-facts.md` 都明确：`agentSoulEvidence`、`cardEvidence`、`timelineEvidence` 已落地并通过 service / CLI tests。
   - 来源：`batchD/g04-post-baseline-audit.md`；`batchD/g04-post-baseline-facts.md`

4. **G-04b 的完成意味着：StorySwarm 已不再只是“安全任务壳”。**
   baseline 现在已经把 `soul`、`cards`、`timeline` 三块显式证据接进 `simulation context-pack`；因此“context-pack 只是空壳”已不再是 truthful 描述。
   - 来源：`batchD/g04-post-baseline-audit.md`；`batchD/g04-post-baseline-facts.md`

5. **G-04 当前最真实的主剩余 blocker，是 `M4 structured agent round outputs` 尚未落地。**
   post-baseline audit 已明确指出：当前主问题不是更泛化的 broader context completeness，而是 pre-M4 的 round output schema。
   - 来源：`batchD/g04-post-baseline-audit.md`

6. **当前实际 round output 仍停留在 pre-M4 baseline。**
   现状仍主要是 `summary`、单个 `action`、`citations`、`evidence`，还没有更完整的结构化回合输出，如 `intent`、`reasoning summary`、`actions[]`、`consistency checks`。
   - 来源：`batchD/g04-post-baseline-audit.md`

7. **因此，G-04 的主后续项应重新命名为：`G-04c: structured agent round outputs (M4)`。**
   这是 post-baseline audit 给出的结论性建议，也是当前最 truthful 的下一阶段命名。
   - 来源：`batchD/g04-post-baseline-audit.md`

8. **ReportAgent evidence gap 仍然存在，但更适合列为次级 / 更接近 P2 的后续项。**
   turn1 ledger 已经说明 ReportAgent 子项本身更接近 P2；post-baseline audit 进一步指出，它不该继续与 M4 同级混写成一个主 blocker。
   - 来源：`docs/reviews/turn1_gaps.md`；`batchD/g04-post-baseline-audit.md`

9. **当前最 truthful 的 G-04 表述应是“两层后续项”，而不是一个宽泛篮子。**
   更准确的写法应为：
   1. `G-04c: structured agent round outputs (M4)` —— 主后续项 / P1
   2. `ReportAgent evidence gap` —— 次级后续项 / 更接近 P2
   - 来源：`batchD/g04-post-baseline-audit.md`

10. **后续 handoff 文档也必须随之切换，避免继续把执行者带回已完成的 G-04b 目标。**
    post-baseline audit 已明确指出：原 `batchD/g04-next-handoff.md` 若继续保留为“去做 G-04b baseline”的执行 handoff，会误导下一位执行者，因此应刷新为 post-baseline state，并把执行入口切到 `G-04c`。
    - 来源：`batchD/g04-post-baseline-audit.md`

## 结论性整理

- **已完成**：`G-04a auth blocker`、`G-04b context completeness baseline`
- **当前主后续项**：`G-04c: structured agent round outputs (M4)`
- **当前次级后续项**：`ReportAgent evidence gap`
- **不应再作为当前主 blocker 复述的内容**：
  - `G-04a auth bug`
  - `context completeness baseline 缺失`
  - “context-pack 只是空壳”
  - 把 `ReportAgent` 与 `StorySwarm baseline` 混成一个同级大包
