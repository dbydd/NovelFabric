# lint follow-up audit

## 目的

只读整理当前 `npm run lint` 的 29 个错误，按**文件 / 类型**分组，并区分：

1. **与 G-04c / post-G04c 直接相关**
2. **与本轮范围无关的既有 debt**

## 依据

### 本次实际命令

```bash
npm run lint
```

### 直接相关范围判定依据

- `batchD/g04c-structured-round-outputs-result.md` 记录的 G-04c 改动文件：
  - `src/simulation/index.ts`
  - `src/swarm/index.ts`
  - `test/simulation/index.test.ts`
  - `test/cli/simulation-swarm.test.ts`
- `batchD/post-g04c-regression-sync-result.md` 记录的 post-G04c 改动文件：
  - `test/acceptance/v4-full-usability.contract.test.ts`
  - `test/agent-runtime/web-safe-tools.test.ts`

> 结论：当前 lint 输出里，**只有 G-04c 变更文件命中报错**；post-G04c 两个测试文件**本次 lint 无报错**。

---

## 总览

| 分类 | 文件数 | 错误数 |
| --- | ---: | ---: |
| 与 G-04c / post-G04c 直接相关 | 3 | 21 |
| 与本轮范围无关的既有 debt | 4 | 8 |
| 合计 | 7 | 29 |

按规则类型汇总：

| 规则 | 数量 |
| --- | ---: |
| `@typescript-eslint/array-type` | 17 |
| `@typescript-eslint/no-unsafe-assignment` | 9 |
| `@typescript-eslint/prefer-optional-chain` | 2 |
| `@typescript-eslint/require-await` | 1 |
| 合计 | 29 |

---

## A. 与 G-04c / post-G04c 直接相关

### A1. `src/simulation/index.ts`

| 行号 | 规则 | 数量 | 判定 |
| --- | --- | ---: | --- |
| 365 | `@typescript-eslint/require-await` | 1 | **G-04c 直接相关** |

说明：
- 该文件在 `batchD/g04c-structured-round-outputs-result.md` 中被明确列为 G-04c 变更文件。
- 这 1 个错误属于 G-04c 改动面内的实现文件 lint。

---

### A2. `test/cli/simulation-swarm.test.ts`

| 行号 | 规则 | 数量 | 判定 |
| --- | --- | ---: | --- |
| 232, 235, 271, 274, 337, 340 | `@typescript-eslint/array-type` | 6 | **G-04c 直接相关** |

说明：
- 该文件在 G-04c 结果文档中被明确列为已修改文件。
- 错误均出现在 G-04c 新增 / 对齐的 structured round output 断言类型定义上。

---

### A3. `test/simulation/index.test.ts`

| 行号 | 规则 | 数量 | 判定 |
| --- | --- | ---: | --- |
| 157, 161, 326, 332, 336, 351, 355, 547, 594 | `@typescript-eslint/array-type` | 9 | **G-04c 直接相关** |
| 375, 384, 389, 400, 634 | `@typescript-eslint/no-unsafe-assignment` | 5 | **G-04c 直接相关** |
| 小计 |  | **14** |  |

说明：
- 该文件在 G-04c 结果文档中被明确列为已修改文件。
- `array-type` 主要来自新增 JSON 断言对象里的 `ReadonlyArray<T>` 写法。
- `no-unsafe-assignment` 主要集中在 `JSON.parse(...)` 后的断言 / 赋值链路。

---

### A 类小结

| 文件 | `array-type` | `no-unsafe-assignment` | `require-await` | 小计 |
| --- | ---: | ---: | ---: | ---: |
| `src/simulation/index.ts` | 0 | 0 | 1 | 1 |
| `test/cli/simulation-swarm.test.ts` | 6 | 0 | 0 | 6 |
| `test/simulation/index.test.ts` | 9 | 5 | 0 | 14 |
| 合计 | 15 | 5 | 1 | **21** |

补充：
- `src/swarm/index.ts` 虽然属于 G-04c 变更文件，但**当前 lint 输出中没有报错**。
- post-G04c 改动文件 `test/acceptance/v4-full-usability.contract.test.ts`、`test/agent-runtime/web-safe-tools.test.ts` **当前 lint 也没有报错**。

---

## B. 与本轮范围无关的既有 debt

### B1. `src/cards/proposals.ts`

| 行号 | 规则 | 数量 | 判定 |
| --- | --- | ---: | --- |
| 468 | `@typescript-eslint/prefer-optional-chain` | 1 | **既有 debt / 非本轮范围** |

说明：
- 属于 cards proposal 逻辑，不在 G-04c / post-G04c 改动面内。

---

### B2. `src/workflow/index.ts`

| 行号 | 规则 | 数量 | 判定 |
| --- | --- | ---: | --- |
| 1008 | `@typescript-eslint/prefer-optional-chain` | 1 | **既有 debt / 非本轮范围** |

说明：
- 属于 workflow closeout 逻辑，不在 G-04c / post-G04c 改动面内。

---

### B3. `test/cards/proposals.test.ts`

| 行号 | 规则 | 数量 | 判定 |
| --- | --- | ---: | --- |
| 135, 182 | `@typescript-eslint/array-type` | 2 | **既有 debt / 非本轮范围** |

说明：
- 对应 cards proposal 测试，不在 G-04c / post-G04c 交付面内。

---

### B4. `test/workflow/index.test.ts`

| 行号 | 规则 | 数量 | 判定 |
| --- | --- | ---: | --- |
| 1008, 1009, 1012, 1013 | `@typescript-eslint/no-unsafe-assignment` | 4 | **既有 debt / 非本轮范围** |

说明：
- 对应 workflow 测试，不在 G-04c / post-G04c 改动面内。

---

### B 类小结

| 文件 | `prefer-optional-chain` | `array-type` | `no-unsafe-assignment` | 小计 |
| --- | ---: | ---: | ---: | ---: |
| `src/cards/proposals.ts` | 1 | 0 | 0 | 1 |
| `src/workflow/index.ts` | 1 | 0 | 0 | 1 |
| `test/cards/proposals.test.ts` | 0 | 2 | 0 | 2 |
| `test/workflow/index.test.ts` | 0 | 0 | 4 | 4 |
| 合计 | 2 | 2 | 4 | **8** |

---

## 最小 lint cleanup 包建议（不改代码，仅给建议）

### 建议包：`Lint-C1 — G-04c scoped cleanup`

**目标：** 只清理与当前 G-04c 直接相关的 21 个错误，不扩到 cards / workflow 既有 debt。

**建议纳入文件：**

1. `src/simulation/index.ts`
2. `test/cli/simulation-swarm.test.ts`
3. `test/simulation/index.test.ts`

**可覆盖错误数：** 21 / 29

**建议处理顺序：**

1. **先清 `src/simulation/index.ts` 的 `require-await`**
   - 这是唯一一个直接落在 G-04c 实现文件上的 src 级 lint 错误。
2. **再统一清两个 simulation/swarm 测试文件里的 `array-type`**
   - 将 `ReadonlyArray<T>` 改为 `readonly T[]` 风格。
3. **最后清 `test/simulation/index.test.ts` 的 `no-unsafe-assignment`**
   - 核心是把 `JSON.parse(...)` 结果的赋值链路收紧，避免 `any` 流入断言对象。

**为什么这是“最小包”：**

- 完全贴合当前 G-04c 交付面；
- 不会把任务扩散到 cards / workflow 子系统；
- 能把当前 lint 红点中的**本轮直接相关部分**一次性收口；
- 但**不会让 `npm run lint` 全绿**，因为仍会剩下 8 个既有 debt。

---

## 如果要全绿，还需要的第二包

### 建议包：`Lint-C2 — non-G04c legacy debt cleanup`

**文件：**
- `src/cards/proposals.ts`
- `src/workflow/index.ts`
- `test/cards/proposals.test.ts`
- `test/workflow/index.test.ts`

**错误数：** 8

**性质：**
- 与本轮 G-04c / post-G04c 交付无直接关系；
- 适合作为单独 debt cleanup，不建议混入 G-04c closeout 叙事。

---

## 结论

当前 29 个 lint 错误里：

- **21 个**属于 **G-04c 直接相关清理面**；
- **8 个**属于 **与本轮无关的既有 debt**；
- **post-G04c 本身没有新增当前 lint 红点**，至少从本次 `npm run lint` 输出看是这样。

因此，最合理的最小 follow-up 不是“全仓 lint 清零”，而是先开一个**只覆盖 3 个 G-04c 相关文件、21 个错误**的 scoped cleanup 包；若需要仓库级 lint 全绿，再另开 legacy debt 包处理剩余 8 个错误。
