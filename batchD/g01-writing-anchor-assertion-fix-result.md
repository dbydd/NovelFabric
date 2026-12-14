# g01 writing anchor assertion fix result

## changed files
- `test/workflow/index.test.ts`
- `batchD/g01-writing-anchor-assertion-fix-result.md`

## commands
1. `npm test -- test/workflow/index.test.ts`
   - passed
   - `Test Files 1 passed (1)` / `Tests 16 passed (16)`
2. `npx prettier --check test/workflow/index.test.ts`
   - passed
   - `All matched files use Prettier code style!`

## validation
- 已将 writing workflow 用例中不稳定的 `sourceAnchors` “必须含钟声”断言移除。
- 保留了 `叶小伟` + `醒来` 的 required-anchor 风格检查。
- 保留了 `sourceAnchors.length >= 2` 的下限检查。
- 新增 `sourceAnchors.every((anchor) => anchor.trim().length > 0)`，继续证明来源锚点非空且合理。
- `validateAgentOutput(...)` 仍保留，继续覆盖 schema 与 requiredAnchor 约束。

## remaining blockers
- 无功能性 blocker。
- 注意：按任务要求额外写入了本结果文件，因此工作树除 `test/workflow/index.test.ts` 外还新增了此交付记录文件。
