import { type Page } from "@playwright/test";
import { access, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { test, expect } from "./helpers/bridge-fixture.js";

type WorkflowSnapshot = {
  readonly statusText: string;
  readonly errorText: string;
  readonly diagnosticText: string;
  readonly completed: number;
  readonly total: number;
  readonly done: boolean;
  readonly failed: boolean;
  readonly workflowStatus?: string;
  readonly nextStage?: string;
  readonly stepRunStatus?: string;
  readonly errorSummary: string;
};

type StepWaitResult = {
  readonly state: "advanced" | "done" | "failed";
  readonly snapshot: WorkflowSnapshot;
};

const WORKFLOW_STEP_TIMEOUT_MS = 900_000;
const WORKFLOW_TOTAL_TIMEOUT_MS = 2_400_000;
const WORKFLOW_REFRESH_SETTLE_MS = 150;
const WORKFLOW_RUNNING_POLL_MS = 4_000;
const WORKFLOW_IDLE_POLL_MS = 1_500;
const WORKFLOW_DIAGNOSTIC_SLICE = 4_000;

test.describe("source workflow", () => {
  test("runs a source inbox workflow through the browser controls", async ({
    page,
    baseURL,
    workspacePath
  }) => {
    test.setTimeout(WORKFLOW_TOTAL_TIMEOUT_MS);
    page.setDefaultTimeout(120_000);

    const testNovelPath = path.resolve(process.cwd(), "fixtures/acceptance/test_novel.txt");
    await access(testNovelPath);

    await ensureKnowledgeRebuildCapability(workspacePath);

    const targetURL = new URL(baseURL);
    targetURL.searchParams.set("workspace", workspacePath);
    targetURL.searchParams.set("actor", "main_agent");

    await page.goto(targetURL.toString(), { waitUntil: "networkidle" });
    await openSourceInbox(page);

    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(testNovelPath);
    await expect(
      page.getByRole("heading", { name: `imports/source/${path.basename(testNovelPath)}` })
    ).toBeVisible({
      timeout: 120_000
    });
    await expect(page.getByText("saved · real workspace").first()).toBeVisible({
      timeout: 120_000
    });

    await openSourceInbox(page);
    await page.getByLabel("带入角色").selectOption("aria");
    await page.getByRole("button", { name: "创建真实工作流" }).click();

    const statusPanel = page.locator(".workflow-status-box").first();
    await expect(statusPanel).toBeVisible({ timeout: 120_000 });
    await expect(statusPanel).toContainText(/Job/);
    await expect(statusPanel).toContainText(/状态/);

    const stepButton = page.getByRole("button", { name: "执行下一步" });
    let snapshot: WorkflowSnapshot;

    for (let step = 0; step < 24; step += 1) {
      snapshot = await readWorkflowSnapshot(page);
      if (snapshot.done) break;
      expect(
        snapshot.failed,
        `Workflow failed before step ${step.toString()}:\n${snapshot.diagnosticText}`
      ).toBe(false);

      const previousCompleted = snapshot.completed;
      await expect(stepButton).toBeEnabled({ timeout: 120_000 });
      await stepButton.click();

      const stepResult = await waitForWorkflowStepTerminal(page, previousCompleted);
      await refreshWorkflowStatusFromUi(page);
      expect(
        stepResult.state,
        `Workflow step ${step.toString()} failed:\n${stepResult.snapshot.diagnosticText}`
      ).not.toBe("failed");
    }

    snapshot = await readWorkflowSnapshot(page);
    expect(snapshot.failed, `Workflow ended in failed state:\n${snapshot.diagnosticText}`).toBe(
      false
    );
    expect(
      snapshot.done,
      `Workflow did not reach done/completed state:\n${snapshot.diagnosticText}`
    ).toBe(true);
    expect(snapshot.completed).toBeGreaterThan(0);
    expect(snapshot.completed).toBe(snapshot.total);

    await page.getByRole("button", { name: "验证结果" }).click();
    const verifyPanel = page.locator(".workflow-verify-panel").first();
    await expect(verifyPanel).toBeVisible({ timeout: 120_000 });
    await expect(verifyPanel.locator("strong")).toHaveText("验证通过");
    await expect(verifyPanel).not.toContainText("验证未通过");

    const artifactList = page.locator(".workflow-artifact-list").first();
    await expect(artifactList).toBeVisible({ timeout: 120_000 });
    await expect(artifactList.locator("article").first()).toBeVisible();
    await expect(artifactList).toContainText("swarm-output");
    await expect(artifactList).toContainText("report-artifact");
    await expect(artifactList).toContainText("writing-draft");
    await expect(artifactList).toContainText(/novelfabric\.swarm\.output|simulation\/rounds\//u);
    await expect(artifactList).toContainText(/novelfabric\.report\.artifact|reports\//u);
    await expect(artifactList).toContainText(/novelfabric\.writing\.draft|writing\/drafts\//u);

    await openArtifactByName(page, "writing-draft");

    const editor = page.locator(".file-editor-card").first();
    await expect(editor).toBeVisible({ timeout: 120_000 });
    const content = await editor.locator("textarea").first().inputValue();
    assertFinalArtifactContent(content);

    const bodyText = await page.locator("body").innerText();
    expect(bodyText).not.toContain(workspacePath);
    expect(bodyText).not.toContain(".novelfabric/tasks");
    expect(bodyText).not.toContain("sessionFile");
    expect(bodyText).not.toMatch(/api[_-]?key|authorization|bearer\s+[a-z0-9._-]+/iu);
  });
});

async function ensureKnowledgeRebuildCapability(workspacePath: string): Promise<void> {
  const capabilityPath = path.join(workspacePath, ".novelfabric", "capabilities.toml");
  const content = await readFile(capabilityPath, "utf8");
  if (content.includes('"knowledge.rebuild"')) return;
  const updated = content.replace('"knowledge.query",', '"knowledge.query", "knowledge.rebuild",');
  if (updated === content) {
    throw new Error("Could not inject knowledge.rebuild into e2e capability manifest.");
  }
  await writeFile(capabilityPath, updated, "utf8");
}

async function openSourceInbox(page: Page): Promise<void> {
  try {
    await page.getByRole("button", { name: "directory imports" }).click({ timeout: 20_000 });
    await page.getByRole("button", { name: /source inbox/i }).click({ timeout: 20_000 });
  } catch {
    await page.getByRole("button", { name: "文件管理" }).click();
    await page.getByText("imports/source").first().click({ timeout: 20_000 });
  }
  await expect(page.getByRole("heading", { name: "真实工作流" })).toBeVisible({
    timeout: 60_000
  });
}

async function readWorkflowSnapshot(page: Page): Promise<WorkflowSnapshot> {
  const statusPanel = page.locator(".workflow-status-box").first();
  const statusText = await statusPanel.innerText().catch(() => "");
  const errorText = await page
    .locator(".error-text")
    .last()
    .textContent()
    .then((value) => value ?? "")
    .catch(() => "");

  const completed = parseWorkflowNumericField(statusText, "状态");
  const total = parseWorkflowNumericField(statusText, "状态", 1);
  const workflowStatus = parseWorkflowField(statusText, "状态")
    ?.split("·")
    .map((part) => part.trim())
    .find((part) =>
      ["planned", "running", "completed", "failed", "cancelled"].includes(part.toLowerCase())
    );
  const nextStage = parseWorkflowField(statusText, "下一步");
  const stepRunStatus = /step\s+([a-z-]+)/iu.exec(statusText)?.[1];
  const failed =
    /failed|工作流执行失败|真实工作流创建失败|验证未通过/iu.test(`${statusText}\n${errorText}`) ||
    workflowStatus?.toLowerCase() === "failed" ||
    stepRunStatus === "failed";
  const done =
    total > 0 &&
    completed >= total &&
    (workflowStatus?.toLowerCase() === "completed" || nextStage === "完成");

  return {
    statusText,
    errorText,
    diagnosticText: buildWorkflowDiagnosticText({
      statusText,
      errorText
    }),
    completed,
    total,
    done,
    failed,
    ...(workflowStatus === undefined ? {} : { workflowStatus }),
    ...(nextStage === undefined ? {} : { nextStage }),
    ...(stepRunStatus === undefined ? {} : { stepRunStatus }),
    errorSummary: errorText.trim().slice(0, 1_000)
  };
}

async function openArtifactByName(page: Page, artifactName: string): Promise<void> {
  const artifactList = page.locator(".workflow-artifact-list").first();
  const artifactCard = artifactList.locator("article", { hasText: artifactName }).first();
  await expect(artifactCard).toBeVisible({ timeout: 120_000 });
  await expect(artifactCard).not.toContainText("[internal-task-artifact]");
  await artifactCard.getByRole("button").first().click();
}

function assertFinalArtifactContent(content: string): void {
  const normalized = content.trim();
  expect(normalized.length).toBeGreaterThan(240);
  expect(normalized).toMatch(/叶小伟|小叶同志/u);
  expect(normalized).toMatch(/装备科|五四式手枪|公安局|临时工/u);
  expect(normalized).toMatch(/第1章|这是哪里|国庆长假/u);
  expect(normalized).not.toMatch(/placeholder|todo|lorem ipsum|待补充|示例|模板内容/u);
  expect(normalized).not.toMatch(/只输出|OUTPUT_SCHEMA_JSON|sourceAnchors must contain/iu);
}

async function waitForWorkflowStepTerminal(
  page: Page,
  previousCompleted: number
): Promise<StepWaitResult> {
  const deadline = Date.now() + WORKFLOW_STEP_TIMEOUT_MS;
  let lastSnapshot = await readWorkflowSnapshot(page);

  while (Date.now() < deadline) {
    await refreshWorkflowStatusFromUi(page);
    lastSnapshot = await readWorkflowSnapshot(page);

    if (lastSnapshot.failed) return { state: "failed", snapshot: lastSnapshot };
    if (lastSnapshot.done) return { state: "done", snapshot: lastSnapshot };
    if (lastSnapshot.completed > previousCompleted) {
      return { state: "advanced", snapshot: lastSnapshot };
    }

    const runStatus = lastSnapshot.stepRunStatus;
    const workflowStatus = lastSnapshot.workflowStatus?.toLowerCase();
    if (runStatus === "failed" || workflowStatus === "failed") {
      return { state: "failed", snapshot: lastSnapshot };
    }
    if (
      (runStatus === "completed" || workflowStatus === "completed") &&
      lastSnapshot.completed <= previousCompleted
    ) {
      await page.waitForTimeout(WORKFLOW_IDLE_POLL_MS);
      continue;
    }

    await page.waitForTimeout(
      runStatus === "running" ? WORKFLOW_RUNNING_POLL_MS : WORKFLOW_IDLE_POLL_MS
    );
  }

  const diagnosticSnapshot = await enrichWorkflowSnapshotForFailure(page, lastSnapshot);
  throw new Error(
    [
      `Timed out waiting for workflow step to finish after ${WORKFLOW_STEP_TIMEOUT_MS.toString()}ms.`,
      `Previous completed: ${previousCompleted.toString()}.`,
      `Last completed: ${diagnosticSnapshot.completed.toString()}/${diagnosticSnapshot.total.toString()}.`,
      `Workflow status: ${diagnosticSnapshot.workflowStatus ?? "unknown"}.`,
      `Next stage: ${diagnosticSnapshot.nextStage ?? "unknown"}.`,
      `Last stepRun: ${diagnosticSnapshot.stepRunStatus ?? "unknown"}.`,
      `Error: ${diagnosticSnapshot.errorSummary || "none"}.`,
      `Status text: ${diagnosticSnapshot.diagnosticText}`
    ].join("\n")
  );
}

async function refreshWorkflowStatusFromUi(page: Page): Promise<void> {
  const refreshButton = page.getByRole("button", { name: "刷新状态" });
  await expect(refreshButton).toBeEnabled({ timeout: 120_000 });
  await refreshButton.click();
  await page.waitForTimeout(WORKFLOW_REFRESH_SETTLE_MS);
}

function parseWorkflowField(statusText: string, label: string): string | undefined {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
  const match = new RegExp(`${escapedLabel}\\s*\\n([^\\n]+)`, "u").exec(statusText);
  const value = match?.[1]?.trim();
  return value === undefined || value.length === 0 ? undefined : value;
}

function parseWorkflowNumericField(statusText: string, label: string, index = 0): number {
  const value = parseWorkflowField(statusText, label);
  if (value === undefined) return 0;
  const match = /(\d+)\/(\d+)/u.exec(value);
  if (match === null) return 0;
  return Number.parseInt(match[index + 1] ?? "0", 10);
}

function buildWorkflowDiagnosticText(parts: {
  readonly statusText: string;
  readonly errorText?: string;
  readonly bodyText?: string;
}): string {
  return [parts.statusText.trim(), parts.errorText?.trim() ?? "", parts.bodyText?.trim() ?? ""]
    .filter((part) => part.length > 0)
    .join("\n\n")
    .slice(0, WORKFLOW_DIAGNOSTIC_SLICE);
}

async function enrichWorkflowSnapshotForFailure(
  page: Page,
  snapshot: WorkflowSnapshot
): Promise<WorkflowSnapshot> {
  const bodyText = await page
    .locator("body")
    .innerText()
    .then((value) => value.trim())
    .catch(() => "");
  return {
    ...snapshot,
    diagnosticText: buildWorkflowDiagnosticText({
      statusText: snapshot.statusText,
      errorText: snapshot.errorText,
      bodyText
    })
  };
}
