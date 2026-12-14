# G-07 Validation Plan

## Reviewer focus
1. `runtime materialize` 是否现在真的写出最小 model-role skeleton，而不是只改文档措辞
2. workflow=`generic-writer` 与 acceptance=`flash-vibe` 的分层是否与 hard gate / QA 文档一致
3. skeleton 是否仍然不包含真实 credentials，也没有放宽 `allowGlobalPiConfig` 或 runtime policy
4. README / docs/qa / STATE / runtime command 描述是否清楚区分：materialize 会 seed skeleton，但不会完成 provider/credentials 初始化
5. 是否误扩展到 G-08 / G-09 或更大设计面

## Verifier commands
- `npm run typecheck`
- `npm run test:runtime`
- `npm test -- test/acceptance/pi-content-acceptance-config.test.ts test/commands/runtime.test.ts test/runtime/config.test.ts`
- `npx prettier --check README.md docs/qa/README.md docs/qa/v4-full-usability-acceptance.md STATE.md src/runtime/config.ts src/commands/runtime.ts test/runtime/config.test.ts test/commands/runtime.test.ts test/acceptance/pi-content-acceptance-config.test.ts`

## Acceptance threshold
- role skeleton 真正落盘到 materialized settings
- provider 仍是 placeholder / credentials not included
- targeted tests 通过
- 文档与脚本/运行模型一致
- 无权限边界放宽
