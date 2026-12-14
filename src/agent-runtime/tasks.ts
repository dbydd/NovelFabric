import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { access, readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { readProcessEnvironment } from "../environment.js";
import { CommandFailure } from "../errors.js";
import type { JsonObject, JsonValue } from "../output.js";
import { resolveRuntimeConfigPaths, type RuntimeThinkingLevel } from "../runtime/config.js";
import { readWorkspaceFile, writeWorkspaceFile, appendWorkspaceFile } from "../workspace/files.js";
import {
  assertPiSdkImportAvailable,
  piAgentRuntimeAdapter,
  runPiSdkAgentTask,
  type PiSdkAgentSessionModule,
  type PiSdkNormalizedEvent,
  type PiSdkWorkflowRuntimeConfig
} from "./pi-adapter.js";
import type { AgentRuntimeLaunchPlan } from "./types.js";

export type AgentTaskCreateRequest = {
  readonly workspacePath: string;
  readonly actor: string;
  readonly title: string;
  readonly instruction: string;
  readonly taskId?: string;
  readonly inputJson?: string;
  readonly contextPackPath?: string;
  readonly allowedCommands?: readonly string[];
  readonly outputSchemaJson?: string;
  readonly reason?: string;
};

export type AgentTaskInspectRequest = {
  readonly workspacePath: string;
  readonly task: string;
};

export type AgentTaskRunRequest = {
  readonly workspacePath: string;
  readonly actor: string;
  readonly task: string;
  readonly runtime: "pi" | "pi-sdk";
  readonly reason?: string;
};

let piSdkModuleForTesting: PiSdkAgentSessionModule | undefined;

export function setAgentTaskPiSdkModuleForTesting(
  sdkModule: PiSdkAgentSessionModule | undefined
): () => void {
  const previous = piSdkModuleForTesting;
  piSdkModuleForTesting = sdkModule;
  return () => {
    piSdkModuleForTesting = previous;
  };
}

export type AgentTaskAbortRequest = {
  readonly workspacePath: string;
  readonly actor: string;
  readonly task: string;
  readonly reason?: string;
};

export type AgentTaskPackage = {
  readonly kind: "novelfabric.agent.task";
  readonly version: 1;
  readonly taskId: string;
  readonly title: string;
  readonly actor: string;
  readonly instruction: string;
  readonly runtime: {
    readonly envelope: "novelfabric.pi.runtime";
    readonly adapter: "@earendil-works/pi-coding-agent";
    readonly policyProfile: "web-safe";
    readonly status: "planned";
  };
  readonly packagePath: string;
  readonly files: AgentTaskPackageFiles;
  readonly createdAt: string;
};

export type AgentTaskPackageFiles = {
  readonly taskMarkdown: string;
  readonly input: string;
  readonly contextPack: string;
  readonly allowedCommands: string;
  readonly outputSchema: string;
  readonly result: string;
  readonly events: string;
};

export type AgentTaskResultStatus =
  | "pending-pi-runtime"
  | "run-recorded"
  | "completed"
  | "aborted"
  | "failed";

export type AgentTaskOutput = JsonObject & {
  readonly kind: "novelfabric.agent.task.output";
  readonly version: 1;
  readonly format: "json" | "text";
  readonly rawText: string;
  readonly parsedJson?: JsonValue;
};

export type AgentTaskRuntimeEvidence = JsonObject & {
  readonly runtimeRoot: string;
  readonly provider: string;
  readonly model: string;
  readonly thinking?: RuntimeThinkingLevel;
  readonly modelPurpose: "production";
  readonly piBin?: string;
  readonly engine: "cli" | "sdk";
  readonly toolPolicy: "--no-tools" | "sdk-web-safe-custom-tools";
  readonly sessionPolicy: "--no-session" | "workspace-session-dir";
  readonly contextPolicy: "--no-context-files" | "sdk-no-context-files";
  readonly stdoutBytes: number;
  readonly stderrBytes: number;
  readonly sessionDirectory?: string;
  readonly sessionId?: string;
  readonly sessionFile?: string;
};

export type AgentTaskResult = JsonObject & {
  readonly kind: "novelfabric.agent.task.result";
  readonly version: 1;
  readonly taskId: string;
  readonly status: AgentTaskResultStatus;
  readonly runtime: "pi" | "pi-sdk";
  readonly actor: string;
  readonly updatedAt: string;
  readonly piSdk: PiSdkAvailability;
  readonly runtimeEvidence?: AgentTaskRuntimeEvidence;
  readonly output?: AgentTaskOutput;
  readonly notes: readonly string[];
};

export type PiSdkAvailability = JsonObject & {
  readonly adapter: "@earendil-works/pi-coding-agent";
  readonly available: boolean;
  readonly launchPlan?: AgentRuntimeLaunchPlan;
  readonly error?: string;
};

export type AgentTaskCreateResult = {
  readonly taskId: string;
  readonly packagePath: string;
  readonly files: AgentTaskPackageFiles;
  readonly writes: readonly AgentTaskWriteSummary[];
};

export type AgentTaskInspectResult = {
  readonly taskId: string;
  readonly packagePath: string;
  readonly task: AgentTaskPackage;
  readonly input: JsonValue;
  readonly contextPack: JsonValue;
  readonly outputSchema: JsonValue;
  readonly result: AgentTaskResult;
  readonly allowedCommands: readonly string[];
  readonly events: readonly AgentTaskEvent[];
};

export type AgentTaskRunResult = {
  readonly taskId: string;
  readonly packagePath: string;
  readonly status: AgentTaskResultStatus;
  readonly piSdk: PiSdkAvailability;
  readonly resultPath: string;
  readonly eventsPath: string;
  readonly writes: readonly AgentTaskWriteSummary[];
};

export type AgentTaskValidationResult = {
  readonly taskId: string;
  readonly packagePath: string;
  readonly valid: boolean;
  readonly checked: readonly string[];
  readonly issues: readonly AgentTaskValidationIssue[];
};

export type AgentTaskStatusResult = {
  readonly taskId: string;
  readonly packagePath: string;
  readonly status: AgentTaskResultStatus;
  readonly updatedAt: string;
  readonly piSdk: PiSdkAvailability;
  readonly eventCount: number;
};

export type AgentTaskAbortResult = {
  readonly taskId: string;
  readonly packagePath: string;
  readonly status: "aborted";
  readonly resultPath: string;
  readonly eventsPath: string;
  readonly writes: readonly AgentTaskWriteSummary[];
};

export type AgentTaskEvent = JsonObject & {
  readonly kind: "novelfabric.agent.task.event";
  readonly version: 1;
  readonly taskId: string;
  readonly type:
    | "created"
    | "run-recorded"
    | "pi-started"
    | "pi-completed"
    | "pi-sdk-event"
    | "aborted"
    | "failed";
  readonly actor: string;
  readonly timestamp: string;
  readonly message: string;
  readonly runtimeEventType?: PiSdkNormalizedEvent["type"];
  readonly toolName?: string;
  readonly denialCode?: string;
  readonly valid?: boolean;
  readonly textBytes?: number;
  readonly terminal?: boolean;
  readonly sequence?: number;
};

export type AgentTaskValidationIssue = {
  readonly severity: "error" | "warning";
  readonly code: string;
  readonly path: string;
  readonly message: string;
};

export type AgentTaskWriteSummary = {
  readonly path: string;
  readonly hash: string;
  readonly bytes: number;
  readonly auditPath: string;
};

const DEFAULT_ALLOWED_COMMANDS = [
  "novelfabric files read",
  "novelfabric files write",
  "novelfabric context-pack build",
  "novelfabric cards validate",
  "novelfabric writing apply-draft"
] as const;

export async function createAgentTask(
  request: AgentTaskCreateRequest
): Promise<AgentTaskCreateResult> {
  const title = requireNonEmpty(request.title, "title");
  const instruction = requireNonEmpty(request.instruction, "instruction");
  const taskId = request.taskId === undefined ? defaultTaskId(title) : safeTaskId(request.taskId);
  const paths = taskPaths(taskId);
  const now = new Date().toISOString();
  const input = parseOptionalJson(request.inputJson, {}, "input-json");
  const contextPack = await resolveContextPack(request.workspacePath, request.contextPackPath);
  const allowedCommands = normalizeAllowedCommands(request.allowedCommands);
  const outputSchema = parseOptionalJson(
    request.outputSchemaJson,
    defaultOutputSchema(),
    "output-schema-json"
  );
  const packageMetadata: AgentTaskPackage = {
    kind: "novelfabric.agent.task",
    version: 1,
    taskId,
    title,
    actor: request.actor,
    instruction,
    runtime: {
      envelope: "novelfabric.pi.runtime",
      adapter: piAgentRuntimeAdapter.packageName,
      policyProfile: "web-safe",
      status: "planned"
    },
    packagePath: paths.packagePath,
    files: paths.files,
    createdAt: now
  };
  const pendingResult: AgentTaskResult = {
    kind: "novelfabric.agent.task.result",
    version: 1,
    taskId,
    status: "pending-pi-runtime",
    runtime: "pi",
    actor: request.actor,
    updatedAt: now,
    piSdk: unavailablePiSdkRecord("not_checked"),
    notes: [
      "Task package created for the NovelFabric-wrapped pi runtime envelope.",
      "No model session has been launched by task creation."
    ]
  };
  const createdEvent = taskEvent({
    taskId,
    actor: request.actor,
    type: "created",
    timestamp: now,
    message: "Agent task package created."
  });

  const writes = [] as AgentTaskWriteSummary[];
  writes.push(
    summarizeWrite(
      await writeWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.taskMarkdown,
        content: taskMarkdown(packageMetadata),
        actor: request.actor,
        reason: request.reason ?? "agent task create task.md"
      })
    )
  );
  writes.push(
    summarizeWrite(
      await writeWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.input,
        content: stableJson(input),
        actor: request.actor,
        reason: request.reason ?? "agent task create input.json"
      })
    )
  );
  writes.push(
    summarizeWrite(
      await writeWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.contextPack,
        content: stableJson(contextPack),
        actor: request.actor,
        reason: request.reason ?? "agent task create context-pack.json"
      })
    )
  );
  writes.push(
    summarizeWrite(
      await writeWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.allowedCommands,
        content: `${allowedCommands.join("\n")}\n`,
        actor: request.actor,
        reason: request.reason ?? "agent task create allowed-commands.md"
      })
    )
  );
  writes.push(
    summarizeWrite(
      await writeWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.outputSchema,
        content: stableJson(outputSchema),
        actor: request.actor,
        reason: request.reason ?? "agent task create output.schema.json"
      })
    )
  );
  writes.push(
    summarizeWrite(
      await writeWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.result,
        content: stableJson(pendingResult),
        actor: request.actor,
        reason: request.reason ?? "agent task create result.json"
      })
    )
  );
  writes.push(
    summarizeWrite(
      await writeWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.events,
        content: `${jsonLine(createdEvent)}\n`,
        actor: request.actor,
        reason: request.reason ?? "agent task create events.jsonl"
      })
    )
  );

  return {
    taskId,
    packagePath: paths.packagePath,
    files: paths.files,
    writes
  };
}

export async function inspectAgentTask(
  request: AgentTaskInspectRequest
): Promise<AgentTaskInspectResult> {
  const taskId = safeTaskId(request.task);
  const paths = taskPaths(taskId);
  const [taskRead, inputRead, contextRead, schemaRead, resultRead, allowedRead, eventsRead] =
    await Promise.all([
      readWorkspaceFile({ workspacePath: request.workspacePath, path: paths.files.taskMarkdown }),
      readWorkspaceFile({ workspacePath: request.workspacePath, path: paths.files.input }),
      readWorkspaceFile({ workspacePath: request.workspacePath, path: paths.files.contextPack }),
      readWorkspaceFile({ workspacePath: request.workspacePath, path: paths.files.outputSchema }),
      readWorkspaceFile({ workspacePath: request.workspacePath, path: paths.files.result }),
      readWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.allowedCommands
      }),
      readWorkspaceFile({ workspacePath: request.workspacePath, path: paths.files.events })
    ]);
  const task = parseTaskMarkdown(taskRead.content, paths.packagePath);
  const input = parseJsonFile(inputRead.content, paths.files.input);
  const contextPack = parseJsonFile(contextRead.content, paths.files.contextPack);
  const outputSchema = parseJsonFile(schemaRead.content, paths.files.outputSchema);
  const result = parseTaskResult(resultRead.content, paths.files.result);
  const allowedCommands = parseAllowedCommands(allowedRead.content);
  const events = parseEvents(eventsRead.content, paths.files.events);
  return {
    taskId,
    packagePath: paths.packagePath,
    task,
    input,
    contextPack,
    outputSchema,
    result,
    allowedCommands,
    events
  };
}

export async function runAgentTask(request: AgentTaskRunRequest): Promise<AgentTaskRunResult> {
  const taskId = safeTaskId(request.task);
  const paths = taskPaths(taskId);
  const inspected = await inspectAgentTask({ workspacePath: request.workspacePath, task: taskId });
  if (inspected.result.status === "aborted") {
    throw new CommandFailure("agent_task_aborted", `Task '${taskId}' has been aborted.`);
  }
  let piSdk: PiSdkAvailability = unavailablePiSdkRecord("not_checked");
  try {
    piSdk = await checkPiSdkAvailabilityOrThrow();
    const runtime = await loadPiWorkflowRuntime();
    const prompt = buildPiTaskPrompt(inspected);
    const startedAt = new Date().toISOString();
    const startedEvent = taskEvent({
      taskId,
      actor: request.actor,
      type: "pi-started",
      timestamp: startedAt,
      message: `Launching pi runtime with provider '${runtime.provider}' and workflow model '${runtime.model}'.`,
      sequence: 0
    });
    const engine = resolvePiRuntimeEngine(request.runtime);
    const pi = await runPiEngineUntilSchemaValid({
      engine,
      runtime,
      prompt,
      taskId,
      workspacePath: request.workspacePath,
      actor: request.actor,
      outputSchema: inspected.outputSchema,
      resultPath: paths.files.result
    });
    const output = pi.output;
    const completedAt = new Date().toISOString();
    const runtimeEvidence: AgentTaskRuntimeEvidence = {
      runtimeRoot: runtime.runtimeRoot,
      provider: runtime.provider,
      model: runtime.model,
      ...(runtime.thinking === undefined ? {} : { thinking: runtime.thinking }),
      modelPurpose: "production",
      piBin: runtime.piBin,
      engine,
      toolPolicy: engine === "sdk" ? "sdk-web-safe-custom-tools" : "--no-tools",
      sessionPolicy: engine === "sdk" ? "workspace-session-dir" : "--no-session",
      contextPolicy: engine === "sdk" ? "sdk-no-context-files" : "--no-context-files",
      stdoutBytes: Buffer.byteLength(pi.stdout, "utf8"),
      stderrBytes: Buffer.byteLength(pi.stderr, "utf8"),
      ...(pi.sessionDirectory === undefined ? {} : { sessionDirectory: pi.sessionDirectory }),
      ...(pi.sessionId === undefined ? {} : { sessionId: pi.sessionId }),
      ...(pi.sessionFile === undefined ? {} : { sessionFile: pi.sessionFile })
    };
    const result: AgentTaskResult = {
      kind: "novelfabric.agent.task.result",
      version: 1,
      taskId,
      status: "completed",
      runtime: request.runtime,
      actor: request.actor,
      updatedAt: completedAt,
      piSdk,
      runtimeEvidence,
      output,
      notes: [
        `Launched the NovelFabric-owned pi runtime configuration through the ${engine} engine with ${engine === "sdk" ? "only NovelFabric web-safe custom tools enabled" : "tools disabled"}.`,
        "The model could not write files directly; NovelFabric captured model output and wrote this result through the shared workspace file service."
      ]
    };
    const completedEvent = taskEvent({
      taskId,
      actor: request.actor,
      type: "pi-completed",
      timestamp: completedAt,
      message: `pi ${engine} runtime completed with non-empty ${output.format} output.`,
      terminal: true,
      sequence: pi.normalizedEvents.length + 1
    });
    const sdkEventLines = pi.normalizedEvents.map((event, index) =>
      jsonLine(taskSdkEvent(taskId, request.actor, event, index + 1))
    );
    const writes = [
      summarizeWrite(
        await writeWorkspaceFile({
          workspacePath: request.workspacePath,
          path: paths.files.result,
          content: stableJson(result),
          actor: request.actor,
          reason: request.reason ?? "agent run pi result record"
        })
      ),
      summarizeWrite(
        await appendWorkspaceFile({
          workspacePath: request.workspacePath,
          path: paths.files.events,
          content: `${jsonLine(startedEvent)}\n${sdkEventLines.join("\n")}${sdkEventLines.length === 0 ? "" : "\n"}${jsonLine(completedEvent)}\n`,
          actor: request.actor,
          reason: request.reason ?? "agent run pi event append"
        })
      )
    ];
    return {
      taskId,
      packagePath: paths.packagePath,
      status: result.status,
      piSdk,
      resultPath: paths.files.result,
      eventsPath: paths.files.events,
      writes
    };
  } catch (error) {
    const failedAt = new Date().toISOString();
    const result: AgentTaskResult = {
      kind: "novelfabric.agent.task.result",
      version: 1,
      taskId,
      status: "failed",
      runtime: request.runtime,
      actor: request.actor,
      updatedAt: failedAt,
      piSdk,
      notes: [runtimeFailureNote(error)]
    };
    const event = taskEvent({
      taskId,
      actor: request.actor,
      type: "failed",
      timestamp: failedAt,
      message: runtimeFailureNote(error),
      runtimeEventType: "session.failed",
      terminal: true,
      sequence: 0
    });
    await writeWorkspaceFile({
      workspacePath: request.workspacePath,
      path: paths.files.result,
      content: stableJson(result),
      actor: request.actor,
      reason: request.reason ?? "agent run failed result record"
    });
    await appendWorkspaceFile({
      workspacePath: request.workspacePath,
      path: paths.files.events,
      content: `${jsonLine(event)}\n`,
      actor: request.actor,
      reason: request.reason ?? "agent run failed event append"
    });
    throw error;
  }
}

export async function validateAgentOutput(
  request: AgentTaskInspectRequest
): Promise<AgentTaskValidationResult> {
  const taskId = safeTaskId(request.task);
  const paths = taskPaths(taskId);
  const checked = Object.values(paths.files);
  const issues: AgentTaskValidationIssue[] = [];
  let inspected: AgentTaskInspectResult | null = null;
  try {
    inspected = await inspectAgentTask(request);
  } catch (error) {
    issues.push({
      severity: "error",
      code: "agent_task_unreadable",
      path: paths.packagePath,
      message: error instanceof Error ? error.message : `Could not inspect task '${taskId}'.`
    });
  }
  if (inspected !== null) {
    if (inspected.task.taskId !== taskId || inspected.result.taskId !== taskId) {
      issues.push({
        severity: "error",
        code: "agent_task_id_mismatch",
        path: paths.packagePath,
        message: "Task metadata and result must use the requested task id."
      });
    }
    if (!isJsonObject(inspected.outputSchema)) {
      issues.push({
        severity: "error",
        code: "invalid_output_schema",
        path: paths.files.outputSchema,
        message: "Output schema must be a JSON object."
      });
    }
    if (inspected.result.status !== "completed") {
      issues.push({
        severity: "error",
        code: "agent_task_not_completed",
        path: paths.files.result,
        message: `Agent task output validation requires completed pi runtime evidence, found ${inspected.result.status}.`
      });
    }
    if (inspected.result.runtimeEvidence === undefined) {
      issues.push({
        severity: "error",
        code: "agent_task_runtime_evidence_missing",
        path: paths.files.result,
        message: "Agent task result must include pi runtime evidence."
      });
    }
    if (inspected.result.output === undefined) {
      issues.push({
        severity: "error",
        code: "agent_task_output_missing",
        path: paths.files.result,
        message: "Agent task result must include captured pi output."
      });
    } else {
      validateAgentTaskOutputContent(
        inspected.result.output,
        inspected.outputSchema,
        paths.files.result,
        issues
      );
    }
    if (inspected.allowedCommands.length === 0) {
      issues.push({
        severity: "warning",
        code: "empty_allowed_commands",
        path: paths.files.allowedCommands,
        message: "Allowed command list is empty; pi runtime tools will have no CLI surface."
      });
    }
  }
  return {
    taskId,
    packagePath: paths.packagePath,
    valid: !issues.some((issue) => issue.severity === "error"),
    checked,
    issues
  };
}

function validateAgentTaskOutputContent(
  output: AgentTaskOutput,
  outputSchema: JsonValue,
  resultPath: string,
  issues: AgentTaskValidationIssue[]
): void {
  if (output.rawText.trim().length === 0) {
    issues.push({
      severity: "error",
      code: "agent_task_output_empty",
      path: resultPath,
      message: "Captured pi output must not be empty."
    });
  }
  if (output.format === "json") {
    if (output.parsedJson === undefined) {
      issues.push({
        severity: "error",
        code: "agent_task_output_json_missing",
        path: resultPath,
        message: "JSON pi output must include parsedJson."
      });
    } else if (
      typeof output.parsedJson === "object" &&
      output.parsedJson !== null &&
      !Array.isArray(output.parsedJson) &&
      Object.keys(output.parsedJson).length === 0
    ) {
      issues.push({
        severity: "error",
        code: "agent_task_output_json_empty",
        path: resultPath,
        message: "JSON pi output must not be an empty object."
      });
    }
  }

  const schemaIssues = validateJsonSchemaValue(
    output.format === "json" ? output.parsedJson : output.rawText,
    outputSchema,
    "output"
  );
  for (const issue of schemaIssues) {
    issues.push({
      severity: "error",
      code: "agent_task_output_schema_mismatch",
      path: resultPath,
      message: issue
    });
  }
}

function validateJsonSchemaValue(
  value: JsonValue | undefined,
  schema: JsonValue,
  pathLabel: string
): string[] {
  if (!isJsonObject(schema)) return [];
  const issues: string[] = [];
  const expectedType = typeof schema["type"] === "string" ? schema["type"] : undefined;
  if (expectedType !== undefined && !jsonValueMatchesType(value, expectedType)) {
    issues.push(`${pathLabel} must be ${expectedType}.`);
    return issues;
  }

  if (expectedType === "object" && isJsonObject(value)) {
    const required = schema["required"];
    if (Array.isArray(required)) {
      for (const field of required) {
        if (typeof field === "string" && value[field] === undefined) {
          issues.push(`${pathLabel}.${field} is required.`);
        }
      }
    }
    const properties = schema["properties"];
    if (isJsonObject(properties)) {
      for (const [field, propertySchema] of Object.entries(properties)) {
        if (value[field] !== undefined && isJsonValue(propertySchema)) {
          issues.push(
            ...validateJsonSchemaValue(value[field], propertySchema, `${pathLabel}.${field}`)
          );
        }
      }
    }
  }

  if (expectedType === "string" && typeof value === "string") {
    const minLength = schema["minLength"];
    if (typeof minLength === "number" && value.length < minLength) {
      issues.push(`${pathLabel} must contain at least ${minLength.toString()} characters.`);
    }
    const containsText = schema["containsText"];
    if (typeof containsText === "string" && !value.includes(containsText)) {
      issues.push(`${pathLabel} must contain '${containsText}'.`);
    }
  }

  if (expectedType === "array" && Array.isArray(value)) {
    const arrayValue: readonly JsonValue[] = value;
    const minItems = schema["minItems"];
    if (typeof minItems === "number" && arrayValue.length < minItems) {
      issues.push(`${pathLabel} must contain at least ${minItems.toString()} items.`);
    }
    const containsText = schema["containsText"];
    if (
      typeof containsText === "string" &&
      !arrayValue.some((item) => typeof item === "string" && item.includes(containsText))
    ) {
      issues.push(`${pathLabel} must include an item containing '${containsText}'.`);
    }
    const containsAllText = schema["containsAllText"];
    if (Array.isArray(containsAllText)) {
      for (const requiredText of containsAllText) {
        if (
          typeof requiredText === "string" &&
          !arrayValue.some((item) => typeof item === "string" && item === requiredText)
        ) {
          issues.push(`${pathLabel} must include exact item '${requiredText}'.`);
        }
      }
    }
    const containsOnlyText = schema["containsOnlyText"];
    if (Array.isArray(containsOnlyText)) {
      const allowedTexts = containsOnlyText.filter(
        (item): item is string => typeof item === "string" && item.length > 0
      );
      for (const item of arrayValue) {
        if (typeof item === "string" && !allowedTexts.includes(item)) {
          issues.push(`${pathLabel} item '${item}' must exactly equal one allowed source text.`);
        }
      }
    }
    const itemSchema = schema["items"];
    if (isJsonValue(itemSchema)) {
      const narrowedItemSchema: JsonValue = itemSchema;
      arrayValue.forEach((item, index) => {
        issues.push(
          ...validateJsonSchemaValue(item, narrowedItemSchema, `${pathLabel}[${index.toString()}]`)
        );
      });
    }
  }

  return issues;
}

function isJsonValue(value: unknown): value is JsonValue {
  return (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean" ||
    Array.isArray(value) ||
    isJsonObject(value)
  );
}

function jsonValueMatchesType(value: JsonValue | undefined, expectedType: string): boolean {
  if (expectedType === "object") return isJsonObject(value);
  if (expectedType === "array") return Array.isArray(value);
  if (expectedType === "string") return typeof value === "string";
  if (expectedType === "number") return typeof value === "number";
  if (expectedType === "boolean") return typeof value === "boolean";
  if (expectedType === "null") return value === null;
  return true;
}

export async function getAgentTaskStatus(
  request: AgentTaskInspectRequest
): Promise<AgentTaskStatusResult> {
  const inspected = await inspectAgentTask(request);
  return {
    taskId: inspected.taskId,
    packagePath: inspected.packagePath,
    status: inspected.result.status,
    updatedAt: inspected.result.updatedAt,
    piSdk: inspected.result.piSdk,
    eventCount: inspected.events.length
  };
}

export async function abortAgentTask(
  request: AgentTaskAbortRequest
): Promise<AgentTaskAbortResult> {
  const taskId = safeTaskId(request.task);
  const paths = taskPaths(taskId);
  await inspectAgentTask({ workspacePath: request.workspacePath, task: taskId });
  const now = new Date().toISOString();
  const result: AgentTaskResult = {
    kind: "novelfabric.agent.task.result",
    version: 1,
    taskId,
    status: "aborted",
    runtime: "pi",
    actor: request.actor,
    updatedAt: now,
    piSdk: unavailablePiSdkRecord("not_checked"),
    notes: [request.reason ?? "Task aborted by operator before runtime execution."]
  };
  const event = taskEvent({
    taskId,
    actor: request.actor,
    type: "aborted",
    timestamp: now,
    message: request.reason ?? "Task aborted."
  });
  const writes = [
    summarizeWrite(
      await writeWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.result,
        content: stableJson(result),
        actor: request.actor,
        reason: request.reason ?? "agent abort result record"
      })
    ),
    summarizeWrite(
      await appendWorkspaceFile({
        workspacePath: request.workspacePath,
        path: paths.files.events,
        content: `${jsonLine(event)}\n`,
        actor: request.actor,
        reason: request.reason ?? "agent abort event append"
      })
    )
  ];
  return {
    taskId,
    packagePath: paths.packagePath,
    status: "aborted",
    resultPath: paths.files.result,
    eventsPath: paths.files.events,
    writes
  };
}

type PiWorkflowRuntimeConfig = PiSdkWorkflowRuntimeConfig & {
  readonly piBin: string;
};

type PiRuntimeEngine = "cli" | "sdk";

type PiProcessResult = {
  readonly stdout: string;
  readonly stderr: string;
  readonly outputText: string;
};

type PiEngineResult = PiProcessResult & {
  readonly output: AgentTaskOutput;
  readonly normalizedEvents: readonly PiSdkNormalizedEvent[];
  readonly sessionDirectory?: string;
  readonly sessionId?: string;
  readonly sessionFile?: string;
};

async function loadPiWorkflowRuntime(): Promise<PiWorkflowRuntimeConfig> {
  const paths = resolveRuntimeConfigPaths(readProcessEnvironment());
  let settings: JsonObject;
  try {
    settings = parseJsonFile(
      await readFile(paths.settingsPath, "utf8"),
      paths.settingsPath
    ) as JsonObject;
  } catch (error) {
    if (error instanceof CommandFailure) throw error;
    throw new CommandFailure(
      "pi_runtime_not_configured",
      `NovelFabric pi runtime settings are required at '${paths.settingsPath}'. Run 'novelfabric runtime materialize' to seed the workflow/acceptance model-role skeleton, then replace placeholder provider values and add credentials.`,
      2
    );
  }
  const modelDefaults = modelDefaultsFromSettings(settings["modelDefaults"]);
  const provider = modelDefaults?.provider ?? stringSetting(settings, "defaultProvider");
  const model = modelDefaults?.model ?? stringSetting(settings, "defaultModel");
  const thinking = modelDefaults?.thinking ?? thinkingSetting(settings, "defaultThinkingLevel");
  const purpose = modelDefaults?.purpose ?? "production";
  if (provider === undefined || model === undefined) {
    throw new CommandFailure(
      "pi_runtime_model_unconfigured",
      "NovelFabric pi workflow runtime requires settings.modelDefaults.provider/model or defaultProvider/defaultModel.",
      2
    );
  }
  if (purpose !== "production" || model === "flash-vibe") {
    throw new CommandFailure(
      "pi_runtime_test_model_for_workflow",
      "agent run must use the production workflow model, normally generic-writer. flash-vibe is reserved for acceptance tests.",
      2
    );
  }
  return {
    runtimeRoot: paths.runtimeRoot,
    provider,
    model,
    ...(thinking === undefined ? {} : { thinking }),
    piBin: await resolvePiBinary()
  };
}

async function resolvePiBinary(): Promise<string> {
  const configured = process.env["NOVELFABRIC_PI_BIN"];
  if (configured !== undefined && configured.trim().length > 0) return configured;
  const local = path.resolve(
    process.cwd(),
    "node_modules",
    ".bin",
    process.platform === "win32" ? "pi.cmd" : "pi"
  );
  try {
    await access(local);
    return local;
  } catch {
    return "pi";
  }
}

async function checkPiSdkAvailabilityOrThrow(): Promise<PiSdkAvailability> {
  try {
    const launchPlan = await assertPiSdkImportAvailable();
    return {
      adapter: piAgentRuntimeAdapter.packageName,
      available: true,
      launchPlan
    };
  } catch (error) {
    throw new CommandFailure(
      "pi_sdk_unavailable",
      `@earendil-works/pi-coding-agent is required for agent run --runtime pi: ${error instanceof Error ? error.message : String(error)}`,
      2
    );
  }
}

function buildPiTaskPrompt(inspected: AgentTaskInspectResult): string {
  return [
    "You are the NovelFabric wrapped pi runtime executing an agent task package.",
    "You must not use tools, write files, edit files, execute bash, or access arbitrary paths.",
    "Return the final task output only. It must be valid JSON conforming to OUTPUT_SCHEMA_JSON.",
    "If OUTPUT_SCHEMA_JSON requires sourceAnchors, copy short exact phrases from INPUT_JSON or CONTEXT_PACK_JSON into that array; do not invent anchors.",
    "The NovelFabric CLI will capture your stdout and write result.json/events.jsonl through audited workspace services.",
    "",
    "TASK_MD:",
    `# ${inspected.task.title}`,
    `task_id: ${inspected.task.taskId}`,
    `actor: ${inspected.task.actor}`,
    "",
    "INSTRUCTION:",
    inspected.task.instruction,
    "",
    "INPUT_JSON:",
    stableJson(inspected.input).trim(),
    "",
    "CONTEXT_PACK_JSON:",
    stableJson(inspected.contextPack).trim(),
    "",
    "ALLOWED_NOVELFABRIC_COMMANDS_FOR_FUTURE_TOOL_ADAPTERS:",
    inspected.allowedCommands.length === 0 ? "(none)" : inspected.allowedCommands.join("\n"),
    "",
    "OUTPUT_SCHEMA_JSON:",
    stableJson(inspected.outputSchema).trim()
  ].join("\n");
}

function resolvePiRuntimeEngine(runtime: AgentTaskRunRequest["runtime"]): PiRuntimeEngine {
  if (runtime === "pi-sdk") return "sdk";
  return "cli";
}

async function runPiEngineUntilSchemaValid(request: {
  readonly engine: PiRuntimeEngine;
  readonly runtime: PiWorkflowRuntimeConfig;
  readonly prompt: string;
  readonly taskId: string;
  readonly workspacePath: string;
  readonly actor: string;
  readonly outputSchema: JsonValue;
  readonly resultPath: string;
}): Promise<PiEngineResult> {
  const attempts = Number(process.env["NOVELFABRIC_AGENT_RUN_ATTEMPTS"] ?? "3");
  let lastIssue = "pi runtime did not return valid output.";
  for (let attempt = 1; attempt <= attempts; attempt += 1) {
    const pi = await runSinglePiEngineAttempt(request);
    const output = parsePiTaskOutput(pi.outputText, request.outputSchema);
    const outputIssues: AgentTaskValidationIssue[] = [];
    validateAgentTaskOutputContent(output, request.outputSchema, request.resultPath, outputIssues);
    const blockingOutputIssue = outputIssues.find((issue) => issue.severity === "error");
    if (blockingOutputIssue === undefined) return { ...pi, output };
    lastIssue = blockingOutputIssue.message;
  }
  throw new CommandFailure(
    "agent_task_output_schema_mismatch",
    `pi ${request.engine} runtime output failed output.schema.json validation after ${attempts.toString()} attempts: ${lastIssue}`,
    2
  );
}

async function runSinglePiEngineAttempt(request: {
  readonly engine: PiRuntimeEngine;
  readonly runtime: PiWorkflowRuntimeConfig;
  readonly prompt: string;
  readonly taskId: string;
  readonly workspacePath: string;
  readonly actor: string;
}): Promise<Omit<PiEngineResult, "output">> {
  if (request.engine === "sdk") {
    const sdkResult = await runPiSdkAgentTask({
      workspacePath: request.workspacePath,
      taskId: request.taskId,
      prompt: request.prompt,
      runtime: request.runtime,
      actor: request.actor,
      ...(piSdkModuleForTesting === undefined ? {} : { sdkModule: piSdkModuleForTesting })
    });
    return {
      stdout: sdkResult.outputText,
      stderr: "",
      outputText: sdkResult.outputText,
      normalizedEvents: sdkResult.normalizedEvents,
      sessionDirectory: sdkResult.sessionDirectory,
      ...(sdkResult.sessionId === undefined ? {} : { sessionId: sdkResult.sessionId }),
      ...(sdkResult.sessionFile === undefined ? {} : { sessionFile: sdkResult.sessionFile })
    };
  }
  const cliResult = runPiProcess({
    runtime: request.runtime,
    prompt: request.prompt,
    taskId: request.taskId
  });
  return { ...cliResult, normalizedEvents: [] };
}

function runPiProcess(request: {
  readonly runtime: PiWorkflowRuntimeConfig;
  readonly prompt: string;
  readonly taskId: string;
}): PiProcessResult {
  const modelArgument =
    request.runtime.thinking === undefined
      ? request.runtime.model
      : `${request.runtime.model}:${request.runtime.thinking}`;
  const promptPath = writePiPromptFile(request.taskId, request.prompt);
  const result = spawnSync(
    request.runtime.piBin,
    [
      "--print",
      "--no-tools",
      "--no-session",
      "--no-context-files",
      "--provider",
      request.runtime.provider,
      "--model",
      modelArgument,
      `@${promptPath}`
    ],
    {
      cwd: process.cwd(),
      env: {
        ...process.env,
        PI_CODING_AGENT_DIR: request.runtime.runtimeRoot,
        PI_SKIP_VERSION_CHECK: "1"
      },
      timeout: resolveAgentRunTimeoutMs(),
      maxBuffer: 1024 * 1024 * 8,
      encoding: "utf8"
    }
  );
  rmSync(path.dirname(promptPath), { recursive: true, force: true });
  if (result.error !== undefined || result.status !== 0) {
    throw new CommandFailure(
      "pi_runtime_failed",
      `pi process failed. status=${String(result.status)} signal=${String(result.signal)} error=${result.error instanceof Error ? result.error.message : String(result.error)} stderr=${result.stderr}`,
      2
    );
  }
  const stdout = result.stdout;
  const stderr = result.stderr;
  const outputText = `${stdout}\n${stderr}`.trim();
  if (outputText.length === 0) {
    throw new CommandFailure("pi_runtime_empty_output", "pi runtime returned empty output.", 2);
  }
  return { stdout, stderr, outputText };
}

export function resolveAgentRunTimeoutMs(
  value: string | undefined = process.env["NOVELFABRIC_AGENT_RUN_TIMEOUT_MS"]
): number {
  const fallback = 600_000;
  if (value === undefined || value.trim().length === 0) return fallback;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 1_000) return fallback;
  return Math.floor(parsed);
}

function writePiPromptFile(taskId: string, prompt: string): string {
  const directory = mkdtempSync(path.join(os.tmpdir(), "novelfabric-agent-run-"));
  const promptPath = path.join(directory, `${taskId}.prompt.md`);
  writeFileSync(promptPath, prompt, "utf8");
  return promptPath;
}

function parsePiTaskOutput(outputText: string, outputSchema: JsonValue): AgentTaskOutput {
  const parsedCandidates = extractJsonObjectCandidates(outputText)
    .map((jsonText) => tryParseJsonValue(jsonText))
    .filter((parsed): parsed is JsonValue => parsed !== undefined);
  for (const parsed of parsedCandidates) {
    if (validateJsonSchemaValue(parsed, outputSchema, "output").length > 0) continue;
    return {
      kind: "novelfabric.agent.task.output",
      version: 1,
      format: "json",
      rawText: outputText,
      parsedJson: parsed
    };
  }
  const firstParsedCandidate = parsedCandidates[0];
  if (firstParsedCandidate !== undefined) {
    return {
      kind: "novelfabric.agent.task.output",
      version: 1,
      format: "json",
      rawText: outputText,
      parsedJson: firstParsedCandidate
    };
  }
  return {
    kind: "novelfabric.agent.task.output",
    version: 1,
    format: "text",
    rawText: outputText
  };
}

function extractJsonObjectCandidates(text: string): readonly string[] {
  const candidates: string[] = [];
  let depth = 0;
  let inString = false;
  let escaped = false;
  let start = -1;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (char === "\\") {
      escaped = true;
      continue;
    }
    if (char === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (char === "{") {
      if (depth === 0) start = index;
      depth += 1;
      continue;
    }
    if (char !== "}" || depth === 0) continue;
    depth -= 1;
    if (depth === 0 && start >= 0) {
      candidates.push(text.slice(start, index + 1));
      start = -1;
    }
  }
  return candidates;
}

function tryParseJsonValue(content: string): JsonValue | undefined {
  try {
    return JSON.parse(content) as JsonValue;
  } catch {
    return undefined;
  }
}

function modelDefaultsFromSettings(value: unknown):
  | {
      readonly provider: string;
      readonly model: string;
      readonly thinking?: RuntimeThinkingLevel;
      readonly purpose: "testing" | "production";
    }
  | undefined {
  if (!isJsonObject(value)) return undefined;
  const provider = stringSetting(value, "provider");
  const model = stringSetting(value, "model");
  const thinking = thinkingSetting(value, "thinking");
  const purpose = value["purpose"];
  if (provider === undefined || model === undefined) return undefined;
  if (purpose !== "testing" && purpose !== "production") return undefined;
  return { provider, model, ...(thinking === undefined ? {} : { thinking }), purpose };
}

function stringSetting(value: JsonObject, key: string): string | undefined {
  const field = value[key];
  return typeof field === "string" && field.trim().length > 0 ? field : undefined;
}

function thinkingSetting(value: JsonObject, key: string): RuntimeThinkingLevel | undefined {
  const field = value[key];
  return isThinkingLevel(field) ? field : undefined;
}

function isThinkingLevel(value: unknown): value is RuntimeThinkingLevel {
  return (
    value === "off" ||
    value === "minimal" ||
    value === "low" ||
    value === "medium" ||
    value === "high" ||
    value === "xhigh"
  );
}

async function resolveContextPack(
  workspacePath: string,
  contextPackPath: string | undefined
): Promise<JsonValue> {
  if (contextPackPath === undefined) {
    return {
      kind: "novelfabric.agent.context-pack",
      version: 1,
      citations: []
    };
  }
  const read = await readWorkspaceFile({ workspacePath, path: contextPackPath });
  return parseJsonFile(read.content, contextPackPath);
}

function unavailablePiSdkRecord(error: string): PiSdkAvailability {
  return {
    adapter: piAgentRuntimeAdapter.packageName,
    available: false,
    error
  };
}

function taskPaths(taskId: string): {
  readonly packagePath: string;
  readonly files: AgentTaskPackageFiles;
} {
  const packagePath = `.novelfabric/tasks/${taskId}`;
  return {
    packagePath,
    files: {
      taskMarkdown: `${packagePath}/task.md`,
      input: `${packagePath}/input.json`,
      contextPack: `${packagePath}/context-pack.json`,
      allowedCommands: `${packagePath}/allowed-commands.md`,
      outputSchema: `${packagePath}/output.schema.json`,
      result: `${packagePath}/result.json`,
      events: `${packagePath}/events.jsonl`
    }
  };
}

function taskMarkdown(task: AgentTaskPackage): string {
  return [
    `# ${task.title}`,
    "",
    `task_id: ${task.taskId}`,
    `actor: ${task.actor}`,
    "runtime: novelfabric-wrapped-pi-sdk",
    "policy: web-safe",
    "",
    "## Instruction",
    "",
    task.instruction,
    "",
    "## Package",
    "",
    `- input: ${task.files.input}`,
    `- context_pack: ${task.files.contextPack}`,
    `- allowed_commands: ${task.files.allowedCommands}`,
    `- output_schema: ${task.files.outputSchema}`,
    `- result: ${task.files.result}`,
    ""
  ].join("\n");
}

function parseTaskMarkdown(content: string, packagePath: string): AgentTaskPackage {
  const title = /^#\s+(.+)$/m.exec(content)?.[1]?.trim() ?? "Untitled Agent Task";
  const taskId = /^task_id:\s*(.+)$/m.exec(content)?.[1]?.trim();
  const actor = /^actor:\s*(.+)$/m.exec(content)?.[1]?.trim() ?? "unknown";
  if (taskId === undefined || taskId.length === 0) {
    throw new CommandFailure("invalid_agent_task", "task.md is missing task_id metadata.");
  }
  const instructionMatch = /## Instruction\s+([\s\S]*?)(?:\n## |$)/.exec(content);
  const instruction = instructionMatch?.[1]?.trim() ?? "";
  return {
    kind: "novelfabric.agent.task",
    version: 1,
    taskId,
    title,
    actor,
    instruction,
    runtime: {
      envelope: "novelfabric.pi.runtime",
      adapter: piAgentRuntimeAdapter.packageName,
      policyProfile: "web-safe",
      status: "planned"
    },
    packagePath,
    files: taskPaths(taskId).files,
    createdAt: "unknown"
  };
}

function parseTaskResult(content: string, filePath: string): AgentTaskResult {
  const parsed = parseJsonFile(content, filePath);
  if (!isJsonObject(parsed) || parsed["kind"] !== "novelfabric.agent.task.result") {
    throw new CommandFailure(
      "invalid_agent_task_result",
      `Agent task result '${filePath}' has an invalid shape.`
    );
  }
  const status = parsed["status"];
  if (
    status !== "pending-pi-runtime" &&
    status !== "run-recorded" &&
    status !== "completed" &&
    status !== "aborted" &&
    status !== "failed"
  ) {
    throw new CommandFailure(
      "invalid_agent_task_result",
      `Agent task result '${filePath}' has an invalid status.`
    );
  }
  return parsed as AgentTaskResult;
}

function parseEvents(content: string, filePath: string): readonly AgentTaskEvent[] {
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line, index) => {
      const parsed = parseJsonFile(line, `${filePath}:${String(index + 1)}`);
      if (!isJsonObject(parsed) || parsed["kind"] !== "novelfabric.agent.task.event") {
        throw new CommandFailure(
          "invalid_agent_task_event",
          `Agent task event '${filePath}:${String(index + 1)}' has an invalid shape.`
        );
      }
      return parsed as AgentTaskEvent;
    });
}

function parseAllowedCommands(content: string): readonly string[] {
  return content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

function parseJsonFile(content: string, filePath: string): JsonValue {
  try {
    return JSON.parse(content) as JsonValue;
  } catch (error) {
    throw new CommandFailure(
      "invalid_json_artifact",
      `Artifact '${filePath}' is not valid JSON: ${error instanceof Error ? error.message : String(error)}`
    );
  }
}

function parseOptionalJson(raw: string | undefined, fallback: JsonValue, label: string): JsonValue {
  if (raw === undefined) return fallback;
  return parseJsonFile(raw, label);
}

function normalizeAllowedCommands(commands: readonly string[] | undefined): readonly string[] {
  const normalized = (commands ?? DEFAULT_ALLOWED_COMMANDS)
    .map((command) => command.trim())
    .filter((command) => command.length > 0);
  return [...new Set(normalized)];
}

function defaultOutputSchema(): JsonObject {
  return {
    type: "object",
    required: ["kind", "version"],
    properties: {
      kind: { type: "string" },
      version: { type: "number" },
      artifacts: { type: "array" },
      notes: { type: "array" }
    }
  };
}

function taskEvent(request: {
  readonly taskId: string;
  readonly type: AgentTaskEvent["type"];
  readonly actor: string;
  readonly timestamp: string;
  readonly message: string;
  readonly runtimeEventType?: PiSdkNormalizedEvent["type"];
  readonly toolName?: string;
  readonly denialCode?: string;
  readonly valid?: boolean;
  readonly textBytes?: number;
  readonly terminal?: boolean;
  readonly sequence?: number;
}): AgentTaskEvent {
  return {
    kind: "novelfabric.agent.task.event",
    version: 1,
    taskId: request.taskId,
    type: request.type,
    actor: request.actor,
    timestamp: request.timestamp,
    message: request.message,
    ...(request.runtimeEventType === undefined
      ? {}
      : { runtimeEventType: request.runtimeEventType }),
    ...(request.toolName === undefined ? {} : { toolName: request.toolName }),
    ...(request.denialCode === undefined ? {} : { denialCode: request.denialCode }),
    ...(request.valid === undefined ? {} : { valid: request.valid }),
    ...(request.textBytes === undefined ? {} : { textBytes: request.textBytes }),
    ...(request.terminal === undefined ? {} : { terminal: request.terminal }),
    ...(request.sequence === undefined ? {} : { sequence: request.sequence })
  };
}

function taskSdkEvent(
  taskId: string,
  actor: string,
  event: PiSdkNormalizedEvent,
  sequence: number
): AgentTaskEvent {
  return taskEvent({
    taskId,
    type: "pi-sdk-event",
    actor,
    timestamp: event.timestamp ?? new Date().toISOString(),
    message: summarizePiSdkEvent(event),
    runtimeEventType: event.type,
    ...structuredPiSdkEventFields(event),
    sequence
  });
}

function structuredPiSdkEventFields(event: PiSdkNormalizedEvent): Partial<AgentTaskEvent> {
  if (event.type === "model.output") {
    return { textBytes: Buffer.byteLength(event.text, "utf8") };
  }
  if (event.type === "tool.requested") {
    return { toolName: event.toolName };
  }
  if (event.type === "tool.denied") {
    return { toolName: event.toolName, denialCode: "web_safe_policy_denied" };
  }
  if (event.type === "validation.completed") {
    return { valid: event.valid };
  }
  if (event.type === "session.completed" || event.type === "session.failed") {
    return { terminal: true };
  }
  return {};
}

const MAX_RUNTIME_FAILURE_NOTE_LENGTH = 500;

function runtimeFailureNote(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  return `pi runtime failed: ${sanitizeDurableRuntimeFailureText(raw)}`;
}

function sanitizeDurableRuntimeFailureText(value: string): string {
  const sanitized = value
    .replace(/\.novelfabric\/tasks\/[^\s"'`)]+/gu, "[internal-task-path]")
    .replace(
      /\b(?:result|events|task|input|context-pack|output\.schema|allowed-commands)\.jsonl?\b/gu,
      "[internal-file]"
    )
    .replace(/\b(?:sessionFile|rawText|parsedJson)\b(?:\s*=\s*[^\s"'`)]+)?/giu, "[redacted]")
    .replace(/Bearer\s+[^\s"']+/giu, "Bearer [redacted]")
    .replace(/sk-[A-Za-z0-9_-]+/gu, "[redacted-secret]")
    .replace(/\b(?:token|secret|api[_-]?key)\b\s*[:=]\s*[^\s"'`)]+/giu, "[redacted-secret]")
    .replace(/\b(?:token|secret)-[A-Za-z0-9_-]+\b/giu, "[redacted-secret]")
    .replace(
      /(?:[A-Za-z]:\\|\/)(?:[^\s"'`{}[\],;:|]+[\\/])+[^\s"'`{}[\],;:|]*/gu,
      "[internal-path]"
    )
    .trim();
  if (sanitized.length <= MAX_RUNTIME_FAILURE_NOTE_LENGTH) return sanitized;
  return `${sanitized.slice(0, MAX_RUNTIME_FAILURE_NOTE_LENGTH - 1)}…`;
}

function summarizePiSdkEvent(event: PiSdkNormalizedEvent): string {
  if (event.type === "model.output")
    return `sdk model output (${event.text.length.toString()} chars)`;
  if (event.type === "tool.requested") return `sdk tool requested: ${event.toolName}`;
  if (event.type === "tool.denied") return `sdk tool denied: ${event.toolName}`;
  if (event.type === "validation.completed")
    return `sdk validation completed: ${event.valid ? "valid" : "invalid"}`;
  if (event.type === "session.failed")
    return `sdk session failed: ${sanitizeDurableRuntimeFailureText(event.message)}`;
  return `sdk ${event.type}`;
}

function requireNonEmpty(value: string, label: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    throw new CommandFailure("invalid_agent_task_input", `Agent task ${label} must not be empty.`);
  }
  return trimmed;
}

function defaultTaskId(title: string): string {
  return `agent-task-${safeTaskId(title).slice(0, 48)}`;
}

function safeTaskId(value: string): string {
  const normalized = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  if (normalized.length === 0 || normalized === "." || normalized === "..") {
    throw new CommandFailure("invalid_agent_task_id", "Agent task id must not be empty.");
  }
  return normalized;
}

function summarizeWrite(write: {
  readonly path: string;
  readonly hash: string;
  readonly bytes: number;
  readonly auditPath: string;
}): AgentTaskWriteSummary {
  return {
    path: write.path,
    hash: write.hash,
    bytes: write.bytes,
    auditPath: write.auditPath
  };
}

function stableJson(value: JsonValue): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function jsonLine(value: JsonValue): string {
  return JSON.stringify(value);
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
