# NovelFabric V4 Acceptance Report

## Run Identity

- Date: 2026-06-16
- Commit: 1ab8db5e8f111e7c3c833bf3a3d60cf258e8f986
- Operator: Pi worker subagent (PASS-grade acceptance/archive closeout evidence attempt)
- Workspace fixture: `fixtures/workspaces/valid-basic`
- NovelFabric pi config root: `/Users/dbydd/.config/novelfabric/pi`
- Workflow model (`generic-writer` expected): `axonhub / generic-writer`
- Acceptance/test model (`flash-vibe` expected): `axonhub / flash-vibe`
- Browser / CLI mode: kept-workspace CLI pi acceptance run completed; browser workflow evidence attempted separately through Playwright
- Closeout state: PARTIAL (real runtime evidence captured, but archive-ready PASS proof still incomplete)

## Commands

```bash
git rev-parse HEAD
NOVELFABRIC_KEEP_PI_ACCEPTANCE_WORKSPACE=1 npm run test:pi-acceptance
npm run test:e2e:workflow
npx prettier --check docs/qa/v4-g01-closeout-acceptance-2026-06-16.md
```

## Runtime Evidence

- Workflow job id: `pi-acceptance`
- pi process command: `node_modules/.bin/pi --print --no-tools --no-session --provider axonhub --model flash-vibe:medium @<workspace>/.novelfabric/pi-acceptance-prompt.md`
- workflow pi provider/model: `axonhub / generic-writer:medium` (from NovelFabric runtime settings modelDefaults)
- acceptance pi provider/model: `axonhub / flash-vibe:medium` (from NovelFabric runtime settings testModelDefaults)
- pi session id: none by design in this hard gate (`--no-session`)
- Event trace path: `.novelfabric/jobs/pi-acceptance/trace.jsonl` (`sha256:72df626085f08ebd272ba4f7140043003f8d8b65c02501c3fba192615861bbe2`)
- Tool policy path: `.novelfabric/capabilities.toml` (`sha256:b2cd1391cdf06dd228751a25646876ad65aca5b1741cb6b14929a56dcb3b4921`)
- Allowed tools: no raw pi tools used in the semantic step (`--no-tools`); workspace capability file explicitly allows only `project.manage`, `files.patch_protected`, and `external_swarm.run` for `main_agent`
- Denied dangerous tools verified: partially evidenced — the hard gate proves the semantic pi call ran with `--no-tools`, but this pass did not independently exercise browser/runtime denial prompts for raw `bash`, raw `write/edit`, network, or arbitrary path access
- Kept workspace path: `/var/folders/dg/g1cgv__94tlf2x5yf0wwqhbc0000gn/T/nf-pi-acceptance-UsGNbz/workspace`
- Workflow state at capture: `.novelfabric/jobs/pi-acceptance/state.json` shows `status: running`, `nextStageIndex: 2`, completed stages `import.normalize` and `import.context-pack` only (`sha256:69edc619b65ec88547a73710ca5b77b136d27f5c6df95ee1fc34d17e57b0ce8f`)

## Workspace Artifacts

| Stage                   | Path                                                 | Hash                                                                      | Validation                                                                          |
| ----------------------- | ---------------------------------------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| import                  | `imports/source/pi-acceptance.txt`                   | `sha256:ba030635d0058ebdaf8c762cad990c6bf949380fb6264cd5c5d49f207c4e1dd9` | source fixture written and re-read through NovelFabric CLI                          |
| import.normalize        | `imports/normalized/pi-acceptance.txt`               | `sha256:ba030635d0058ebdaf8c762cad990c6bf949380fb6264cd5c5d49f207c4e1dd9` | trace + artifacts prove normalized source creation                                  |
| import.context-pack     | `simulation/context-packs/import-pi-acceptance.json` | `sha256:7f9b4b215a79daacff3056feb166242b572b4851e5ededaa97644289e0366947` | JSON contains `叶小伟` / `钟声` / `第二章` in `sourceExcerpt`                       |
| context-pack            | `simulation/context-packs/pi-acceptance.json`        | `sha256:4c5401245386cd011f0e2ab5934a45dc38adb1d0ed9329914977e6a3e6b780fb` | canonical context pack includes citation, source hash, and line range               |
| workflow job metadata   | `.novelfabric/jobs/pi-acceptance/job.json`           | `sha256:9d2ccfa95f9f67b46fd3f0ecac4e28bfab54fa9e4a5cfb787c6f0d2bbbcb806a` | job binds actor `main_agent`, role `main_agent`, source path, and timestamps        |
| workflow artifact index | `.novelfabric/jobs/pi-acceptance/artifacts.json`     | `sha256:b06c4a269e57ead9cb0230eaa0fbc0e2fadda5d0043c258bc635c8db86ddd40c` | artifactCount `3`; records normalized source + both context packs                   |
| pi content acceptance   | `reports/pi-acceptance-output.json`                  | `sha256:3faac04c5bd2384d192326aa8b25204bc1e4127427098a5302614d428663306c` | saved semantic JSON mentions `叶小伟` / `钟声` / `第二章` and validates after write |
| cards                   | no new card artifact produced in this run            | N/A                                                                       | hard pi gate proves runtime/content path only; it does not fill canonical cards     |
| simulation/swarm        | no swarm artifact produced in this run               | N/A                                                                       | not exercised by `test:pi-acceptance`                                               |
| report                  | `reports/pi-acceptance-output.json`                  | `sha256:3faac04c5bd2384d192326aa8b25204bc1e4127427098a5302614d428663306c` | acceptance output written as workspace report artifact                              |
| writing                 | no chapter/draft artifact produced in this run       | N/A                                                                       | agent JSON suggested next action only; no chapter materialization                   |

## Audit Evidence

- Audit JSONL paths: `.novelfabric/audit/files/2026-06-16.jsonl` (`sha256:d8a831e61c6af44f08db201abfd65a5324d129ac466679083aa3c0e98e63e809`)
- Protected write checks: audit log records protected writes to `.novelfabric/jobs/pi-acceptance/{plan,job,artifacts,trace,state}.json*` with capability `files.patch_protected`
- Non-protected content writes recorded: audit log records `imports/source/pi-acceptance.txt`, `imports/normalized/pi-acceptance.txt`, both context packs, and `reports/pi-acceptance-output.json` under capability `project.manage`
- Conflict/symlink/path traversal checks: not directly exercised in this pass; those remain covered by existing repo gates rather than this acceptance attempt

## Browser Evidence

- Playwright command attempted: `npm run test:e2e:workflow`
- Result: did not complete within the 900s worker timeout; no PASS-grade browser closeout obtained in this pass
- Playwright trace: `test-results/.playwright-artifacts-0/traces/e2590cbf1791b2fa6ffc-e05f9997aae3f2f6c1ae.trace`
- Playwright network log: `test-results/.playwright-artifacts-0/traces/e2590cbf1791b2fa6ffc-e05f9997aae3f2f6c1ae.network`
- Controls reached before timeout: source inbox opened, `fixtures/acceptance/test_novel.txt` uploaded, workflow plan created, workflow job started, status panel rendered, `执行下一步` and `刷新状态` UI loops exercised
- Observed blocker from trace: the test harness repeatedly waits on `.error-text` via `.last().innerText()` for 120s at a time when no error node exists, while the workflow UI remains at `running · 1/16` with next step `import.context-pack`; this is precise evidence of why the browser proof is still missing, but it is not itself a product PASS
- No console/direct API bypass confirmed: partial only — the trace proves Playwright drove UI controls and bridge endpoints, but the run did not finish the full browser acceptance contract

## Result

- PASS / FAIL / PARTIAL: PARTIAL
- Acceptance evidence newly captured in this pass:
  1. a real kept-workspace pi acceptance run succeeded and produced concrete runtime root, provider/model, workspace path, job metadata, context-pack paths, output path, artifact hashes, trace path, and audit JSONL evidence;
  2. the hard gate proves the semantic step ran through NovelFabric-owned pi configuration and saved validated JSON content back into the workspace;
  3. a browser-backed evidence attempt was made and produced real Playwright trace/network artifacts plus a narrowed blocker, instead of a generic “browser evidence missing” statement.
- Implemented gaps closed: this pass does **not** close G-01. It replaces the old N/A-heavy report with real runtime and artifact evidence and narrows the remaining gap from generic acceptance insufficiency to two precise closeout deficits: incomplete PASS-grade browser proof and incomplete canonical business-resource materialization proof.
- Remaining gaps:
  1. `test:pi-acceptance` proves only the import/context-pack + semantic-output hard gate; it does **not** prove PASS-grade canonical cards, memory, timeline, simulation, report, and writing completeness in one real path.
  2. the kept-workspace workflow state remains only partially advanced (`import.normalize` and `import.context-pack` complete), so this run is not archive-ready workflow closeout evidence.
  3. browser acceptance is still short of PASS because `npm run test:e2e:workflow` did not complete and the captured trace shows the UI test stuck around `.error-text` polling while the visible workflow state remained `running · 1/16`.
  4. dangerous-tool denial evidence is still incomplete at PASS/archive level in this report; the semantic hard gate used `--no-tools`, but this pass did not newly capture explicit denial transcripts for raw `bash`, raw `write/edit`, arbitrary path, or network.
- Follow-up owner: PASS acceptance/archive closeout follow-up
