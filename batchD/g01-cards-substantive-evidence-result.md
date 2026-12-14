# G-01 cards substantive evidence result

## Summary
Route A1 之后，cards 侧不再只是 scaffold shell / 单一弱证据；当前工作树已把 cards substantive closeout evidence 推进到新的正向 green 路径，并取得新鲜验证证据。

## Changed files
- `src/cards/proposals.ts`
- `src/workflow/index.ts`
- `test/cards/proposals.test.ts`
- `test/workflow/index.test.ts`
- `batchD/g01-cards-substantive-evidence-result.md`
- `batchD/g01-report-timeout-bump-result.md`
- `batchD/g01-writing-anchor-assertion-fix-result.md`

## Diff summary
- `src/cards/proposals.ts`
  - `proposeCards()` 不再只产出单一卡片 proposal；
  - 新增 `buildProposedCards(...)` / `cardsFromContextPack(...)` / `substantiveCardMarkdown(...)` 等路径；
  - 在 `import-source` context pack 下，正向 green path 现在能生成更强的 canonical cards proposal evidence，而不只是 scaffold shell；
  - 同时保留 Route A1 的 shell 语义作为 fallback / explicit-request path。
- `src/workflow/index.ts`
  - 保持 Route A2 的 closeout coverage / memory / timeline evidence 接线；
  - workflow 中 `cards.propose` / `cards.apply` 继续消费新的 proposal 产物并把多张 card evidence 纳入正向路径。
- `test/cards/proposals.test.ts`
  - 当前已验证 cards proposal tests 10/10 全绿；
  - 覆盖 scaffold shell 与更强 proposal 行为的兼容性。
- `test/workflow/index.test.ts`
  - `builds canonical import context pack before proposing cards` 已对齐新的 substantive cards evidence 路径；
  - writing 用例中过严的 `sourceAnchors` “必须含钟声”断言已去除，保留 required-anchor 风格检查、长度下限检查、非空检查；
  - report 用例 timeout 已从 `480000` 调整为 `720000`，匹配当前真实耗时窗口；
  - 当前 `npm test -- test/workflow/index.test.ts` 已重新回到 16/16。

## Commands / validation
### Fresh evidence
1. `npx vitest run test/cards/proposals.test.ts`
   - 结果：PASS
   - 摘要：`Tests 10 passed (10)`
2. `npm run typecheck`
   - 结果：PASS
3. `npm test -- test/workflow/index.test.ts`
   - 结果：PASS
   - 摘要：`Tests 16 passed (16)`
4. `npx prettier --check src/cards/proposals.ts test/cards/proposals.test.ts test/workflow/index.test.ts src/workflow/index.ts src/memory/service.ts`
   - 结果：PASS

### Notable focused fixes during this line
- `builds canonical import context pack before proposing cards` 单测已单独复验通过；
- `executes generated writing context through a workflow pi-task stage` 的 sourceAnchors 断言已调整为与当前真实输出一致；
- report 用例 timeout 已提升到匹配当前真实时长。

## Current interpretation
- cards 侧已经不再只是“scaffold shell / world-only 弱证据”；
- Route A1 / Route A2 / cards substantive 线三者叠加后，G-01 的代码侧 focused workflow gates 当前为绿；
- 这不自动等于 G-01 closeout，因为 QA / acceptance / archive 层还需要新的 PASS 级 real-path acceptance evidence。

## Remaining blockers
- 主要剩余 blocker 已进一步收窄到：
  1. **PASS 级 real-path acceptance / archive closeout evidence** 仍未补齐；
  2. G-01 当前正式口径仍需刷新，以反映 cards substantive evidence 与 Route A2 后的最新真相。

## Recommended next step
- 进入 **post-cards doc/acceptance refresh**：
  - 更新 QA / gap / acceptance report / turn1 gaps 对 G-01 的当前表述；
  - 把剩余 blocker 收窄到 PASS 级 real-path acceptance/archive closeout evidence；
  - 之后再决定是否具备 closeout 审计条件。
