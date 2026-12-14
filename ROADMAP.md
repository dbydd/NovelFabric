# ROADMAP

> Status: 本文件改为 **historical roadmap / pointer**。当前主线不再按旧 Rust backend + 独立 frontend 阶段推进；请以 `README.md`、`PROJECT.md`、`CODEX_INFO.md`、`STATE.md` 和 `docs/qa/v4-full-usability-acceptance.md` 作为当前 V4 TypeScript mono app 的真实入口。

## Current V4 operating path

1. Root-level TypeScript mono app is the active line.
2. Verify entry points are split into:
   - quick local gate: `npm run verify:quick`
   - full local/browser gate: `npm run verify:full`
   - `npm run test:acceptance` covers repo-local acceptance/workflow contracts only
   - credentials-required pi gates: `npm run test:pi-acceptance` and `npm run test:pi-sdk-acceptance` remain separate from `verify:full` / `test:acceptance`
3. Browser workflow evidence uses canonical fixture `fixtures/acceptance/test_novel.txt`.
4. New implementation work must open a fresh gap with explicit tests before expanding scope.

## Historical phases retained for archive context only

The older Phase 0-9 roadmap described the pre-V4 direction (Rust backend foundation, separate frontend shell, and older acceptance phrasing). Keep it only as migration context, not as the current execution contract.
