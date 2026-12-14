Implemented G-01 PASS-grade real-path acceptance / archive closeout evidence attempt.
Changed files: docs/qa/v4-g01-closeout-acceptance-2026-06-16.md, docs/qa/v4-full-usability-acceptance.md, docs/architecture/v4-canonical-resource-materialization-gap.md, docs/reviews/turn1_gaps.md, /var/folders/dg/g1cgv__94tlf2x5yf0wwqhbc0000gn/T/pi-subagents-uid-501/chain-runs/df7d64ee/progress.md.
Validation: `NOVELFABRIC_KEEP_PI_ACCEPTANCE_WORKSPACE=1 npm run test:pi-acceptance` passed; `npm run test:e2e:workflow` was attempted but timed out after 900s; `npx prettier --check docs/qa/v4-g01-closeout-acceptance-2026-06-16.md docs/qa/v4-full-usability-acceptance.md docs/architecture/v4-canonical-resource-materialization-gap.md docs/reviews/turn1_gaps.md` passed after formatting.
Open risks/questions: G-01 still cannot be upgraded to PASS/archive-ready because browser closeout remains incomplete and the kept-workspace pi hard gate still proves only import/context-pack plus saved semantic output rather than full canonical business-resource completeness.
Recommended next step: Use the refreshed report as the source of truth and target the final two blockers only: finish PASS-grade browser closeout and capture one real path that materially covers canonical cards/memory/timeline/simulation/report/writing completeness.

## changed files
- docs/qa/v4-g01-closeout-acceptance-2026-06-16.md
- docs/qa/v4-full-usability-acceptance.md
- docs/architecture/v4-canonical-resource-materialization-gap.md
- docs/reviews/turn1_gaps.md
- /var/folders/dg/g1cgv__94tlf2x5yf0wwqhbc0000gn/T/pi-subagents-uid-501/chain-runs/df7d64ee/progress.md

## commands
1. `NOVELFABRIC_KEEP_PI_ACCEPTANCE_WORKSPACE=1 npm run test:pi-acceptance`
   - Result: PASS
   - Key stdout JSON:
     - `runtimeRoot`: `/Users/dbydd/.config/novelfabric/pi`
     - `workflowProvider`: `axonhub`
     - `workflowModel`: `generic-writer`
     - `acceptanceProvider`: `axonhub`
     - `acceptanceModel`: `flash-vibe`
     - `workspacePath`: `/var/folders/dg/g1cgv__94tlf2x5yf0wwqhbc0000gn/T/nf-pi-acceptance-UsGNbz/workspace`
     - `contextPackPath`: `simulation/context-packs/import-pi-acceptance.json`
     - `outputPath`: `reports/pi-acceptance-output.json`
2. `npm run test:e2e:workflow`
   - Result: FAILED/TIMEOUT in this worker
   - Summary: Playwright launched and produced trace/network artifacts, but the worker timed out after 900s.
3. `npx prettier --check docs/qa/v4-g01-closeout-acceptance-2026-06-16.md docs/qa/v4-full-usability-acceptance.md docs/architecture/v4-canonical-resource-materialization-gap.md docs/reviews/turn1_gaps.md`
   - First result: FAIL (`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md`, `docs/reviews/turn1_gaps.md` needed formatting)
4. `npx prettier --write docs/qa/v4-g01-closeout-acceptance-2026-06-16.md docs/reviews/turn1_gaps.md`
   - Result: PASS
5. `npx prettier --check docs/qa/v4-g01-closeout-acceptance-2026-06-16.md docs/qa/v4-full-usability-acceptance.md docs/architecture/v4-canonical-resource-materialization-gap.md docs/reviews/turn1_gaps.md`
   - Result: PASS

## actual evidence captured

### pi acceptance kept-workspace evidence
- Workspace kept at: `/var/folders/dg/g1cgv__94tlf2x5yf0wwqhbc0000gn/T/nf-pi-acceptance-UsGNbz/workspace`
- Workflow job id: `pi-acceptance`
- Workflow state file: `.novelfabric/jobs/pi-acceptance/state.json`
  - hash: `sha256:69edc619b65ec88547a73710ca5b77b136d27f5c6df95ee1fc34d17e57b0ce8f`
  - status at capture: `running`
  - completed stages: `import.normalize`, `import.context-pack`
  - next stage index: `2`
- Workflow trace: `.novelfabric/jobs/pi-acceptance/trace.jsonl`
  - hash: `sha256:72df626085f08ebd272ba4f7140043003f8d8b65c02501c3fba192615861bbe2`
- Workflow artifact index: `.novelfabric/jobs/pi-acceptance/artifacts.json`
  - hash: `sha256:b06c4a269e57ead9cb0230eaa0fbc0e2fadda5d0043c258bc635c8db86ddd40c`
  - contains 3 recorded artifacts
- Audit JSONL: `.novelfabric/audit/files/2026-06-16.jsonl`
  - hash: `sha256:d8a831e61c6af44f08db201abfd65a5324d129ac466679083aa3c0e98e63e809`
- Tool/capability policy: `.novelfabric/capabilities.toml`
  - hash: `sha256:b2cd1391cdf06dd228751a25646876ad65aca5b1741cb6b14929a56dcb3b4921`
  - allows only `project.manage`, `files.patch_protected`, `external_swarm.run` for `main_agent`
- Runtime config root: `/Users/dbydd/.config/novelfabric/pi`
  - settings path inspected safely: `/Users/dbydd/.config/novelfabric/pi/settings.json`
  - safe non-secret fields captured:
    - `defaultProvider`: `axonhub`
    - `modelDefaults`: provider `axonhub`, model `generic-writer`, thinking `medium`
    - `testModelDefaults`: provider `axonhub`, model `flash-vibe`, thinking `medium`
- pi semantic execution command shape from script inspection:
  - `node_modules/.bin/pi --print --no-tools --no-session --provider axonhub --model flash-vibe:medium @<workspace>/.novelfabric/pi-acceptance-prompt.md`

### artifact paths and hashes
- `imports/source/pi-acceptance.txt`
  - `sha256:ba030635d0058ebdaf8c762cad990c6bf949380fb6264cd5c5d49f207c4e1dd9`
- `imports/normalized/pi-acceptance.txt`
  - `sha256:ba030635d0058ebdaf8c762cad990c6bf949380fb6264cd5c5d49f207c4e1dd9`
- `simulation/context-packs/import-pi-acceptance.json`
  - `sha256:7f9b4b215a79daacff3056feb166242b572b4851e5ededaa97644289e0366947`
  - contains `sourceExcerpt` with `叶小伟` / `钟声` / `第二章`
- `simulation/context-packs/pi-acceptance.json`
  - `sha256:4c5401245386cd011f0e2ab5934a45dc38adb1d0ed9329914977e6a3e6b780fb`
  - contains citation/source hash/line range for `imports/normalized/pi-acceptance.txt`
- `reports/pi-acceptance-output.json`
  - `sha256:3faac04c5bd2384d192326aa8b25204bc1e4127427098a5302614d428663306c`
  - validated saved JSON includes `semanticExecution: true`, summary mentioning `叶小伟` / `钟声` / `第二章`, and nextAction text
- `.novelfabric/jobs/pi-acceptance/job.json`
  - `sha256:9d2ccfa95f9f67b46fd3f0ecac4e28bfab54fa9e4a5cfb787c6f0d2bbbcb806a`

### browser evidence attempt
- Command attempted: `npm run test:e2e:workflow`
- Generated artifacts:
  - `test-results/.playwright-artifacts-0/traces/e2590cbf1791b2fa6ffc-e05f9997aae3f2f6c1ae.trace`
  - `test-results/.playwright-artifacts-0/traces/e2590cbf1791b2fa6ffc-e05f9997aae3f2f6c1ae.network`
- Evidence from trace/network:
  - browser reached `http://127.0.0.1:56955/?workspace=...&actor=main_agent`
  - uploaded `fixtures/acceptance/test_novel.txt`
  - triggered `/api/bridge/workflow/plan`, `/start`, `/artifacts`, `/verify`
  - visible workflow state captured in trace stayed at `running · 1/16` with next step `import.context-pack`
  - repeated waits on `.error-text`.last() consumed 120s each when no error node existed
- Outcome significance:
  - this narrows the browser blocker from “no evidence” to “real trace exists but run did not complete”; it is still not PASS evidence

## remaining blockers
1. The hard pi acceptance run is real, but it only proves import/context-pack plus saved semantic JSON output. It does not prove PASS-grade canonical cards/memory/timeline/simulation/report/writing completeness.
2. The kept workspace’s workflow state is still only partially advanced (`import.normalize` and `import.context-pack` complete), so it is not archive-ready closeout proof.
3. Browser workflow evidence remains incomplete because `npm run test:e2e:workflow` timed out. The trace narrows the blocker to repeated `.error-text` polling while the UI remained at `running · 1/16`, but that is still a blocker, not a PASS.
4. Explicit PASS-grade dangerous-tool denial transcripts are still absent from this report. The semantic hard gate used `--no-tools`, which is useful evidence, but it is not the full denial-proof set.

## diff summary
- Replaced the N/A-heavy G-01 acceptance report with real kept-workspace runtime evidence, artifact hashes, audit paths, and a truthful PARTIAL result.
- Updated the full usability acceptance doc to record that a real kept-workspace pi hard gate now exists, while keeping G-01 PARTIAL.
- Updated the canonical materialization gap doc to reflect that real runtime/content-path evidence now exists without closing the gap.
- Updated the turn1 review gaps doc so G-01 now points at the narrowed final blockers: PASS-grade browser closeout and canonical business-resource completeness proof.
