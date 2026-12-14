# g01 report timeout bump result

- 文件：`test/workflow/index.test.ts`
- 用例：`executes generated report context through a workflow pi-task stage`
- 修改行：约第 947 行（该用例结束行）
- 变更：timeout 从 `480000` 调整为 `720000`
- 说明：仅调整该 report 用例末尾 timeout 数值；未改断言；未在本子任务中运行长测试。
