# G-01 closeout semantics facts

只读核对范围：
- `src/workflow/index.ts`
- `test/workflow/index.test.ts`
- `docs/architecture/v4-canonical-resource-materialization-gap.md`
- `docs/qa/v4-g01-closeout-acceptance-2026-06-16.md`

结论：**当前 docs 里的 G-01 open/PARTIAL 状态能直接找到；但其两条核心 blocker 叙事里，至少一条已被当前代码直接否定，另一条表述过宽。**

## 可直接找到 / 能成立

| assertion | 直接证据 | verdict |
| --- | --- | --- |
| workflow verify 现在有 closeoutCoverage 语义 | `src/workflow/index.ts:261`, `:883-901` 返回 `closeoutCoverage`；`:917-929` 定义 closeout resource roots；`:984-1036` 定义 closeout issue 规则 | 能直接找到 |
| closeout coverage 覆盖 canonical roots（cards/memory/timeline/simulation/writing） | `src/workflow/index.ts:917-929` 明列 `cards/*`、`memory/*`、`timeline/branches`、`simulation/turns`、`simulation/logs`、`writing/chapters` | 能直接找到 |
| repo 内已有 focused workflow closeout 测试，且正向用例断言 completed workflow 的 closeoutCoverage | `test/workflow/index.test.ts:949+` 的 writing 主路径；`:1173-1231` 断言 `verification.valid === true`、`status === "completed"`，并检查 `closeoutCoverage` | 能直接找到 |
| 当前正向 closeout 测试接受 `memory/global`、`memory/chapters`、`memory/agents`、`timeline/branches` 为空 | `test/workflow/index.test.ts:1184-1214` 对这些 roots 明确断言 `artifactPath: null` / `readable: false` / `substantive: false` / `hasProvenance: false` | 能直接找到 |
| 当前正向 closeout 测试要求 `cards/world`、`simulation/turns`、`simulation/logs`、`writing/chapters` 为 substantive/non-template/hasProvenance | `test/workflow/index.test.ts:1178-1231` | 能直接找到 |
| 缺失 closeout 资源时会返回稳定 issue | `test/workflow/index.test.ts:1237-1319` 断言 `workflow_closeout_resource_absent` 出现在 `memory/global`、`timeline/branches` | 能直接找到 |
| gap/acceptance 文档当前都把 G-01 定性为未关闭 | `docs/architecture/v4-canonical-resource-materialization-gap.md:126-138`；`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md:61-64` 都写 `PARTIAL` / gap 仍 open | 能直接找到 |
| “workflow closeout coverage is now represented in the repo” 这句文档自述与代码/测试表层一致 | doc: `v4-canonical-resource-materialization-gap.md:128`；code/test 如上 | 能直接找到 |

## 不能直接找到 / 被当前代码否定 / 仅为文档自述

| assertion | 直接证据 | verdict |
| --- | --- | --- |
| `writing.apply` 仍 reaches `materializeWorkflowCloseoutArtifacts()` 并 deterministic 生成 `memory/*` / `timeline/branches/*` | docs 这样写：`v4-canonical-resource-materialization-gap.md:134`、`docs/qa/v4-g01-closeout-acceptance-2026-06-16.md:63`；但当前 `src/workflow/index.ts:1768-1781` 的 `writing.apply` 只调用 `applyWritingDraft(...)` 并产出 `writing/chapters/<jobId>.md`；本文件内也**找不到** `materializeWorkflowCloseoutArtifacts` 定义/调用 | **不能成立；被当前代码直接否定** |
| focused workflow closeout test 仍 hand-seed canonical `cards/*` 并 patch workflow artifact manifests | docs 这样写：gap doc `:135`、acceptance doc `:63`；但当前正向 writing closeout 主路径测试 `test/workflow/index.test.ts:949-1235` 是真实 workflow 链，不在该用例里手工写 `cards/*` 或回写 `.novelfabric/jobs/.../artifacts.json` | **表述过宽；对当前正向主路径不成立** |
| 仓内完全不存在手工 `cards/*` / artifacts manifest 造景 | `test/workflow/index.test.ts` 里**其他** fixture/负向测试仍会手工构造：如 `:1242-1274` 把 `cards/characters|rules|scenes|world` 写进 artifact fixture；`:714-736`, `:802-828`, `:1917-1921` 等处会改写 `artifacts.json` | **不能说“完全没有”；但它不等于正向 closeout 主路径仍依赖这些造景** |
| `npm test -- test/workflow/index.test.ts` passing `16/16` | 只在文档中自述：`v4-canonical-resource-materialization-gap.md:128`；在本次只读核对的 code/test/doc 内容里，没有独立运行证据或嵌入式产物 | **仅文档自述，不能从当前四个文件直接证实** |
| `npm run typecheck` passing | 只在文档中自述：`v4-canonical-resource-materialization-gap.md:129` | **仅文档自述** |
| `npx prettier --check src/workflow/index.ts test/workflow/index.test.ts` passing | 只在文档中自述：`v4-canonical-resource-materialization-gap.md:129` | **仅文档自述** |
| “Route B closes ... contract coverage against false closeout claims” | `docs/qa/v4-g01-closeout-acceptance-2026-06-16.md:62` 有此说法，但本次核对范围未包含 contract test 文件，无法从指定四个文件直接核实 | **在本核对范围内不能证实** |

## 最小事实总结

1. **代码/测试层真实现状**：workflow closeout coverage 机制确实存在，并且当前正向 writing workflow 测试把 `memory/*` 与 `timeline/branches` 为空视为可接受现状。
2. **文档状态结论**：`PARTIAL` / gap 未关闭，这个高层状态在两份文档中是一致的。
3. **文档 blocker 叙事失真点**：
   - “`writing.apply` 仍调用 `materializeWorkflowCloseoutArtifacts()`”这一条，**被当前 `src/workflow/index.ts` 直接否定**。
   - “focused workflow closeout test 仍 hand-seed cards/patch manifest”这一条，**若指当前正向 writing closeout 主路径，则不成立；若泛指测试文件里仍有 fixture/负向造景，则部分成立，但表述不精确**。
4. **因此**：当前四个文件支持“G-01 仍未 closeout”的状态判断，但**不支持** docs 中那套旧的核心原因叙事原样继续成立。
