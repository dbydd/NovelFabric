import { Command } from "commander";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";

import type { PiSdkAgentSessionModule } from "../../src/agent-runtime/pi-adapter.js";
import {
  resolveAgentRunTimeoutMs,
  setAgentTaskPiSdkModuleForTesting
} from "../../src/agent-runtime/tasks.js";
import { addAgentTaskCommands } from "../../src/commands/agent.js";
import {
  createSemanticImportTask,
  materializeSemanticImportFromAgentTask
} from "../../src/import/semantic.js";
import { buildImportContextPack } from "../../src/import/source.js";
import { readWorkspaceFile, writeWorkspaceFile } from "../../src/workspace/files.js";

const VALID_FIXTURE = path.resolve(import.meta.dirname, "../../fixtures/workspaces/valid-basic");

const cliEnvelopeSchema = z.union([
  z.object({
    ok: z.literal(true),
    command: z.string(),
    data: z.looseObject({
      taskId: z.string().optional(),
      packagePath: z.string().optional(),
      status: z.string().optional(),
      eventCount: z.number().optional(),
      valid: z.boolean().optional(),
      issues: z.array(z.looseObject({ code: z.string() })).optional(),
      writes: z.array(z.looseObject({ path: z.string(), auditPath: z.string() })).optional(),
      files: z.looseObject({ taskMarkdown: z.string() }).optional(),
      piSdk: z.looseObject({ adapter: z.string(), available: z.boolean() }).optional()
    })
  }),
  z.object({
    ok: z.literal(false),
    error: z.object({ code: z.string(), message: z.string() })
  })
]);

type CliEnvelope = z.infer<typeof cliEnvelopeSchema>;

const itRealPiCli = process.env["NOVELFABRIC_RUN_REAL_PI_CLI_TEST"] === "1" ? it : it.skip;

describe("agent task command module", () => {
  let workspacePath: string;

  it("uses a real-path-friendly pi runtime timeout while keeping invalid overrides safe", () => {
    expect(resolveAgentRunTimeoutMs(undefined)).toBe(600_000);
    expect(resolveAgentRunTimeoutMs("")).toBe(600_000);
    expect(resolveAgentRunTimeoutMs("abc")).toBe(600_000);
    expect(resolveAgentRunTimeoutMs("999")).toBe(600_000);
    expect(resolveAgentRunTimeoutMs("1200000")).toBe(1_200_000);
  });

  beforeEach(async () => {
    workspacePath = await fs.mkdtemp(path.join(os.tmpdir(), "nf-agent-task-test-"));
    await fs.cp(VALID_FIXTURE, workspacePath, { recursive: true });
    await grantProtectedTaskWrite(workspacePath);
  });

  afterEach(async () => {
    await fs.rm(workspacePath, { recursive: true, force: true });
    process.exitCode = undefined;
  });

  it("creates and inspects a complete pi runtime task package", async () => {
    const createResult = await runCommand([
      "agent",
      "task",
      "create",
      "--workspace",
      workspacePath,
      "--actor",
      "main_agent",
      "--task-id",
      "chapter-draft-001",
      "--title",
      "Chapter Draft",
      "--instruction",
      "Draft a chapter from the provided context pack.",
      "--input-json",
      JSON.stringify({ source: "imports/source/test_novel.txt" }),
      "--allowed-command",
      "novelfabric files read",
      "--allowed-command",
      "novelfabric writing apply-draft",
      "--json"
    ]);

    expect(createResult.ok).toBe(true);
    if (!createResult.ok) throw new Error("Expected create success.");
    expect(createResult.command).toBe("agent task create");
    expect(createResult.data).toMatchObject({
      taskId: "chapter-draft-001",
      packagePath: ".novelfabric/tasks/chapter-draft-001"
    });
    expect(createResult.data.writes).toHaveLength(7);
    expect(createResult.data.files?.taskMarkdown).toBe(
      ".novelfabric/tasks/chapter-draft-001/task.md"
    );

    for (const fileName of [
      "task.md",
      "input.json",
      "context-pack.json",
      "allowed-commands.md",
      "output.schema.json",
      "result.json",
      "events.jsonl"
    ]) {
      await expect(
        fs.stat(path.join(workspacePath, ".novelfabric", "tasks", "chapter-draft-001", fileName))
      ).resolves.toBeDefined();
    }

    const inspectResult = await runCommand([
      "agent",
      "task",
      "inspect",
      "--workspace",
      workspacePath,
      "--task",
      "chapter-draft-001",
      "--json"
    ]);

    expect(inspectResult.ok).toBe(true);
    if (inspectResult.ok) {
      expect(inspectResult.command).toBe("agent task inspect");
      expect(inspectResult.data.taskId).toBe("chapter-draft-001");
    }

    const pendingValidation = await runCommand([
      "agent",
      "output",
      "validate",
      "--workspace",
      workspacePath,
      "--task",
      "chapter-draft-001",
      "--json"
    ]);
    expect(pendingValidation.ok).toBe(true);
    if (pendingValidation.ok) {
      expect(pendingValidation.data.valid).toBe(false);
      expect(pendingValidation.data.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "agent_task_not_completed" }),
          expect.objectContaining({ code: "agent_task_runtime_evidence_missing" }),
          expect.objectContaining({ code: "agent_task_output_missing" })
        ])
      );
    }
  });

  itRealPiCli(
    "records real pi run status, validates output, and aborts through audited workspace writes (opt-in real pi/provider coverage; default coverage lives in npm run test:pi-acceptance)",
    async () => {
      await runCommand([
        "agent",
        "task",
        "create",
        "--workspace",
        workspacePath,
        "--actor",
        "main_agent",
        "--task-id",
        "runtime-check",
        "--title",
        "Runtime Check",
        "--instruction",
        'Return one JSON object only: {"kind":"novelfabric.agent.test-output","version":1,"summary":"generic-writer processed runtime-check"}.',
        "--output-schema-json",
        JSON.stringify({
          type: "object",
          required: ["kind", "version", "summary"],
          properties: {
            kind: { type: "string" },
            version: { type: "number" },
            summary: { type: "string" }
          }
        }),
        "--json"
      ]);

      const previousTimeout = process.env["NOVELFABRIC_AGENT_RUN_TIMEOUT_MS"];
      process.env["NOVELFABRIC_AGENT_RUN_TIMEOUT_MS"] = "180000";

      try {
        const runResult = await runCommand([
          "agent",
          "run",
          "--workspace",
          workspacePath,
          "--actor",
          "main_agent",
          "--task",
          "runtime-check",
          "--runtime",
          "pi",
          "--json"
        ]);

        expect(runResult.ok).toBe(true);
        if (!runResult.ok) throw new Error("Expected run success.");
        expect(runResult.command).toBe("agent run");
        expect(runResult.data.status).toBe("completed");
        expect(runResult.data.piSdk?.adapter).toBe("@earendil-works/pi-coding-agent");

        const statusResult = await runCommand([
          "agent",
          "status",
          "--workspace",
          workspacePath,
          "--task",
          "runtime-check",
          "--json"
        ]);
        expect(statusResult.ok).toBe(true);
        if (statusResult.ok) {
          expect(statusResult.command).toBe("agent status");
          expect(statusResult.data).toMatchObject({ status: "completed", eventCount: 3 });
        }

        const validateResult = await runCommand([
          "agent",
          "output",
          "validate",
          "--workspace",
          workspacePath,
          "--task",
          "runtime-check",
          "--json"
        ]);
        expect(validateResult.ok).toBe(true);
        if (validateResult.ok) {
          expect(validateResult.command).toBe("agent output validate");
          expect(validateResult.data.valid).toBe(true);
          expect(validateResult.data.issues).toEqual([]);
        }

        const abortResult = await runCommand([
          "agent",
          "abort",
          "--workspace",
          workspacePath,
          "--actor",
          "main_agent",
          "--task",
          "runtime-check",
          "--reason",
          "operator stopped task",
          "--json"
        ]);
        expect(abortResult.ok).toBe(true);
        if (abortResult.ok) {
          expect(abortResult.command).toBe("agent abort");
          expect(abortResult.data.status).toBe("aborted");
          expect(abortResult.data.writes?.every((write) => write.auditPath.length > 0)).toBe(true);
        }

        const resultFile = await readWorkspaceFile({
          workspacePath,
          path: ".novelfabric/tasks/runtime-check/result.json"
        });
        expect(JSON.parse(resultFile.content)).toMatchObject({ status: "aborted" });
      } finally {
        if (previousTimeout === undefined) {
          delete process.env["NOVELFABRIC_AGENT_RUN_TIMEOUT_MS"];
        } else {
          process.env["NOVELFABRIC_AGENT_RUN_TIMEOUT_MS"] = previousTimeout;
        }
      }
    },
    210000
  );

  it("runs the pi-sdk CLI path through an injectable web-safe SDK seam", async () => {
    const restoreSdkModule = setAgentTaskPiSdkModuleForTesting(
      fakePiSdkModuleForCliTest({
        outputText:
          '{"kind":"novelfabric.agent.sdk-test-output","version":1,"summary":"sdk engine processed cli task"}'
      })
    );
    try {
      await runCommand([
        "agent",
        "task",
        "create",
        "--workspace",
        workspacePath,
        "--actor",
        "main_agent",
        "--task-id",
        "sdk-cli-check",
        "--title",
        "SDK CLI Check",
        "--instruction",
        "Return the SDK CLI check JSON.",
        "--output-schema-json",
        JSON.stringify({
          type: "object",
          required: ["kind", "version", "summary"],
          properties: {
            kind: { type: "string" },
            version: { type: "number" },
            summary: { type: "string", containsText: "sdk engine" }
          }
        }),
        "--json"
      ]);

      const runResult = await runCommand([
        "agent",
        "run",
        "--workspace",
        workspacePath,
        "--actor",
        "main_agent",
        "--task",
        "sdk-cli-check",
        "--runtime",
        "pi-sdk",
        "--json"
      ]);

      expect(runResult.ok).toBe(true);
      if (!runResult.ok) throw new Error("Expected pi-sdk run success.");
      expect(runResult.data.status).toBe("completed");

      const resultFile = await readWorkspaceFile({
        workspacePath,
        path: ".novelfabric/tasks/sdk-cli-check/result.json"
      });
      const resultJson = JSON.parse(resultFile.content) as {
        runtime?: string;
        runtimeEvidence?: { engine?: string; toolPolicy?: string; sessionPolicy?: string };
        output?: { rawText?: string };
      };
      expect(resultJson.runtime).toBe("pi-sdk");
      expect(resultJson.runtimeEvidence).toMatchObject({
        engine: "sdk",
        toolPolicy: "sdk-web-safe-custom-tools",
        sessionPolicy: "workspace-session-dir"
      });
      expect(resultJson.output?.rawText).toContain("sdk engine processed cli task");

      const eventsFile = await readWorkspaceFile({
        workspacePath,
        path: ".novelfabric/tasks/sdk-cli-check/events.jsonl"
      });
      expect(eventsFile.content).toContain('"type":"pi-sdk-event"');
      expect(eventsFile.content).toContain("sdk model output");
    } finally {
      restoreSdkModule();
    }
  });

  it("fails pi-sdk runs when the SDK does not emit model.output events", async () => {
    const restoreSdkModule = setAgentTaskPiSdkModuleForTesting(
      fakePiSdkModuleForCliTest({
        outputText:
          '{"kind":"novelfabric.agent.sdk-fallback-output","version":1,"summary":"sdk fallback assistant text processed cli task"}',
        emitModelOutput: false
      })
    );
    try {
      await runCommand([
        "agent",
        "task",
        "create",
        "--workspace",
        workspacePath,
        "--actor",
        "main_agent",
        "--task-id",
        "sdk-fallback-check",
        "--title",
        "SDK Fallback Check",
        "--instruction",
        "Return the SDK fallback check JSON.",
        "--output-schema-json",
        JSON.stringify({
          type: "object",
          required: ["kind", "version", "summary"],
          properties: {
            kind: { type: "string" },
            version: { type: "number" },
            summary: { type: "string", containsText: "sdk fallback" }
          }
        }),
        "--json"
      ]);

      await expect(
        runCommand([
          "agent",
          "run",
          "--workspace",
          workspacePath,
          "--actor",
          "main_agent",
          "--task",
          "sdk-fallback-check",
          "--runtime",
          "pi-sdk",
          "--json"
        ])
      ).rejects.toMatchObject({ code: "pi_sdk_empty_output" });
    } finally {
      restoreSdkModule();
    }
  });

  it("accepts pi-sdk output when the first brace block is invalid but a later JSON object is valid", async () => {
    const restoreSdkModule = setAgentTaskPiSdkModuleForTesting(
      fakePiSdkModuleForCliTest({
        outputText: [
          '模型解释：{"note":"“这不是合法 JSON 字符串”"}',
          '{"kind":"novelfabric.agent.sdk-late-json-output","version":1,"summary":"sdk engine processed later valid json"}'
        ].join("\n")
      })
    );
    try {
      await runCommand([
        "agent",
        "task",
        "create",
        "--workspace",
        workspacePath,
        "--actor",
        "main_agent",
        "--task-id",
        "sdk-late-json-check",
        "--title",
        "SDK Late JSON Check",
        "--instruction",
        "Return the SDK late JSON check output.",
        "--output-schema-json",
        JSON.stringify({
          type: "object",
          required: ["kind", "version", "summary"],
          properties: {
            kind: { type: "string", containsText: "sdk-late-json-output" },
            version: { type: "number" },
            summary: { type: "string", containsText: "later valid json" }
          }
        }),
        "--json"
      ]);

      const runResult = await runCommand([
        "agent",
        "run",
        "--workspace",
        workspacePath,
        "--actor",
        "main_agent",
        "--task",
        "sdk-late-json-check",
        "--runtime",
        "pi-sdk",
        "--json"
      ]);

      expect(runResult.ok).toBe(true);
      if (!runResult.ok) throw new Error("Expected pi-sdk late JSON run success.");
      expect(runResult.data.status).toBe("completed");

      const resultFile = await readWorkspaceFile({
        workspacePath,
        path: ".novelfabric/tasks/sdk-late-json-check/result.json"
      });
      const resultJson = JSON.parse(resultFile.content) as {
        output?: { format?: string; parsedJson?: { kind?: string; summary?: string } };
      };
      expect(resultJson.output?.format).toBe("json");
      expect(resultJson.output?.parsedJson).toMatchObject({
        kind: "novelfabric.agent.sdk-late-json-output",
        summary: "sdk engine processed later valid json"
      });
    } finally {
      restoreSdkModule();
    }
  });

  it("materializes semantic import from agent results whose rawText includes invalid leading brace blocks", async () => {
    const restoreSdkModule = setAgentTaskPiSdkModuleForTesting(
      fakePiSdkModuleForCliTest({
        outputText: [
          '前置说明：{"bad":"“leading prose brace block should be ignored”"}',
          JSON.stringify({
            kind: "novelfabric.import.semantic-output",
            version: 1,
            summary:
              "叶小伟在钟楼附近进入故事，城市边缘的钟声推动第二章的选择，并为后续卡片生成提供稳定语义事实。",
            chapters: [
              {
                title: "第一章 起点",
                summary: "叶小伟抵达钟楼并进入故事入口，明确建立场景起点。",
                sourceAnchors: ["第一章 起点", "叶小伟抵达钟楼"]
              },
              {
                title: "第二章 回声",
                summary: "城市边缘的钟声形成新的事件压力并承接章节推进。",
                sourceAnchors: ["第二章 回声", "城市边缘传来钟声"]
              }
            ],
            characters: [
              {
                name: "叶小伟",
                summary: "叶小伟是抵达钟楼并面对钟声事件的主要角色。",
                sourceAnchors: ["叶小伟抵达钟楼"]
              }
            ],
            events: [
              {
                title: "钟声响起",
                summary: "城市边缘传来的钟声推动后续选择并形成关键事件。",
                sourceAnchors: ["城市边缘传来钟声"]
              }
            ],
            cardSeeds: [
              {
                kind: "character",
                title: "叶小伟",
                summary: "基于源文本生成的人物卡种子，并保留明确引文锚点。",
                sourceAnchors: ["叶小伟抵达钟楼"]
              },
              {
                kind: "scene",
                title: "钟楼与城市边缘",
                summary: "基于钟楼和城市边缘钟声生成的场景卡种子。",
                sourceAnchors: ["城市边缘传来钟声"]
              }
            ],
            sourceAnchors: ["第一章 起点", "叶小伟抵达钟楼", "第二章 回声", "城市边缘传来钟声"],
            citations: [
              "imports/source/semantic-cli.txt",
              "simulation/context-packs/import-semantic-cli.json"
            ]
          })
        ].join("\n")
      })
    );
    try {
      await fs.writeFile(
        path.join(workspacePath, "imports/source/semantic-cli.txt"),
        "第一章 起点\n叶小伟抵达钟楼。\n第二章 回声\n城市边缘传来钟声。\n",
        "utf8"
      );
      const contextPack = await buildImportContextPack({
        workspacePath,
        actor: "main_agent",
        sourcePath: "imports/source/semantic-cli.txt",
        outputPath: "simulation/context-packs/import-semantic-cli.json"
      });
      const task = await createSemanticImportTask({
        workspacePath,
        actor: "main_agent",
        taskId: "semantic-cli-late-json",
        sourcePath: "imports/source/semantic-cli.txt",
        contextPackPath: contextPack.outputPath
      });

      const runResult = await runCommand([
        "agent",
        "run",
        "--workspace",
        workspacePath,
        "--actor",
        "main_agent",
        "--task",
        task.taskId,
        "--runtime",
        "pi-sdk",
        "--json"
      ]);
      expect(runResult.ok).toBe(true);
      if (!runResult.ok) throw new Error("Expected semantic import task run success.");

      const semanticResult = await materializeSemanticImportFromAgentTask({
        workspacePath,
        actor: "main_agent",
        taskId: task.taskId,
        contextPackPath: contextPack.outputPath,
        sourcePath: "imports/source/semantic-cli.txt",
        outputPath: "imports/semantic/semantic-cli.json"
      });

      expect(semanticResult.artifactPath).toBe("imports/semantic/semantic-cli.json");

      const savedSemantic = JSON.parse(
        await fs.readFile(path.join(workspacePath, "imports/semantic/semantic-cli.json"), "utf8")
      ) as {
        readonly kind: string;
        readonly summary: string;
        readonly sourceAnchors: readonly string[];
      };
      expect(savedSemantic.kind).toBe("novelfabric.import.semantic");
      expect(savedSemantic.summary).toContain("叶小伟在钟楼附近进入故事");
      expect(savedSemantic.sourceAnchors).toEqual(
        expect.arrayContaining(["叶小伟抵达钟楼", "城市边缘传来钟声"])
      );
    } finally {
      restoreSdkModule();
    }
  });

  it("rejects completed pi output that does not match output.schema.json", async () => {
    await runCommand([
      "agent",
      "task",
      "create",
      "--workspace",
      workspacePath,
      "--actor",
      "main_agent",
      "--task-id",
      "schema-check",
      "--title",
      "Schema Check",
      "--instruction",
      "Return schema checked output.",
      "--output-schema-json",
      JSON.stringify({
        type: "object",
        required: ["kind", "version", "summary"],
        properties: {
          kind: { type: "string" },
          version: { type: "number" },
          summary: { type: "string" }
        }
      }),
      "--json"
    ]);
    await writeWorkspaceFile({
      workspacePath,
      path: ".novelfabric/tasks/schema-check/result.json",
      actor: "main_agent",
      content: JSON.stringify(
        {
          kind: "novelfabric.agent.task.result",
          version: 1,
          taskId: "schema-check",
          status: "completed",
          runtime: "pi",
          actor: "main_agent",
          updatedAt: new Date().toISOString(),
          piSdk: { adapter: "@earendil-works/pi-coding-agent", available: true },
          runtimeEvidence: {
            runtimeRoot: "/tmp/novelfabric/pi",
            provider: "axonhub",
            model: "generic-writer",
            modelPurpose: "production",
            piBin: "pi",
            toolPolicy: "--no-tools",
            sessionPolicy: "--no-session",
            contextPolicy: "--no-context-files",
            stdoutBytes: 10,
            stderrBytes: 0
          },
          output: {
            kind: "novelfabric.agent.task.output",
            version: 1,
            format: "json",
            rawText: '{"kind":"novelfabric.agent.test-output","version":1}',
            parsedJson: { kind: "novelfabric.agent.test-output", version: 1 }
          },
          notes: []
        },
        null,
        2
      ),
      reason: "test schema mismatch result"
    });

    const validateResult = await runCommand([
      "agent",
      "output",
      "validate",
      "--workspace",
      workspacePath,
      "--task",
      "schema-check",
      "--json"
    ]);
    expect(validateResult.ok).toBe(true);
    if (validateResult.ok) {
      expect(validateResult.data.valid).toBe(false);
      expect(validateResult.data.issues).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ code: "agent_task_output_schema_mismatch" })
        ])
      );
    }
  });

  it("validates exact source anchor schema constraints", async () => {
    const sourceAnchors = ["叶小伟醒来", "城市边缘传来钟声", "第二章"];
    await runCommand([
      "agent",
      "task",
      "create",
      "--workspace",
      workspacePath,
      "--actor",
      "main_agent",
      "--task-id",
      "anchor-schema-check",
      "--title",
      "Anchor Schema Check",
      "--instruction",
      "Return exact source anchors.",
      "--output-schema-json",
      JSON.stringify({
        type: "object",
        required: ["kind", "version", "sourceAnchors"],
        properties: {
          kind: { type: "string" },
          version: { type: "number" },
          sourceAnchors: {
            type: "array",
            minItems: sourceAnchors.length,
            containsAllText: sourceAnchors,
            containsOnlyText: sourceAnchors,
            items: { type: "string", minLength: 2 }
          }
        }
      }),
      "--json"
    ]);

    await writeCompletedTaskResult(workspacePath, "anchor-schema-check", {
      kind: "novelfabric.agent.anchor-test-output",
      version: 1,
      sourceAnchors
    });
    const validResult = await runCommand([
      "agent",
      "output",
      "validate",
      "--workspace",
      workspacePath,
      "--task",
      "anchor-schema-check",
      "--json"
    ]);
    expect(validResult.ok).toBe(true);
    if (validResult.ok) {
      expect(validResult.data.valid).toBe(true);
      expect(validResult.data.issues).toEqual([]);
    }

    for (const invalidAnchors of [
      ["叶小伟醒来（模型补充）", "城市边缘传来钟声", "第二章"],
      ["叶小伟醒来 城市边缘传来钟声 第二章"],
      ["叶小伟醒来", "城市边缘传来钟声"]
    ]) {
      await writeCompletedTaskResult(workspacePath, "anchor-schema-check", {
        kind: "novelfabric.agent.anchor-test-output",
        version: 1,
        sourceAnchors: invalidAnchors
      });
      const invalidResult = await runCommand([
        "agent",
        "output",
        "validate",
        "--workspace",
        workspacePath,
        "--task",
        "anchor-schema-check",
        "--json"
      ]);
      expect(invalidResult.ok).toBe(true);
      if (invalidResult.ok) {
        expect(invalidResult.data.valid).toBe(false);
        expect(invalidResult.data.issues).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ code: "agent_task_output_schema_mismatch" })
          ])
        );
      }
    }
  });

  it("keeps task package writes behind protected workspace capabilities", async () => {
    await fs.writeFile(
      path.join(workspacePath, ".novelfabric", "capabilities.toml"),
      '[main_agent]\nallow = ["project.manage"]\n\n',
      "utf8"
    );

    await expect(
      runCommand([
        "agent",
        "task",
        "create",
        "--workspace",
        workspacePath,
        "--actor",
        "main_agent",
        "--task-id",
        "denied-task",
        "--title",
        "Denied Task",
        "--instruction",
        "This should not bypass protected writes.",
        "--json"
      ])
    ).rejects.toMatchObject({ code: "capability_denied" });
  });
});

async function writeCompletedTaskResult(
  workspacePath: string,
  taskId: string,
  parsedJson: Record<string, unknown>
): Promise<void> {
  await writeWorkspaceFile({
    workspacePath,
    path: `.novelfabric/tasks/${taskId}/result.json`,
    actor: "main_agent",
    content: JSON.stringify(
      {
        kind: "novelfabric.agent.task.result",
        version: 1,
        taskId,
        status: "completed",
        runtime: "pi",
        actor: "main_agent",
        updatedAt: new Date().toISOString(),
        piSdk: { adapter: "@earendil-works/pi-coding-agent", available: true },
        runtimeEvidence: {
          runtimeRoot: "/tmp/novelfabric/pi",
          provider: "axonhub",
          model: "generic-writer",
          modelPurpose: "production",
          piBin: "pi",
          toolPolicy: "--no-tools",
          sessionPolicy: "--no-session",
          contextPolicy: "--no-context-files",
          stdoutBytes: 10,
          stderrBytes: 0
        },
        output: {
          kind: "novelfabric.agent.task.output",
          version: 1,
          format: "json",
          rawText: JSON.stringify(parsedJson),
          parsedJson
        },
        notes: []
      },
      null,
      2
    ),
    reason: "test completed task result"
  });
}

async function grantProtectedTaskWrite(workspacePath: string): Promise<void> {
  await fs.writeFile(
    path.join(workspacePath, ".novelfabric", "capabilities.toml"),
    [
      "[main_agent]",
      'allow = ["project.manage", "files.patch_protected", "external_swarm.run", "report.render", "report.apply", "knowledge.query", "cards.propose", "cards.apply", "writing.draft", "writing.apply", "writing.export", "simulation.create", "simulation.append_turn", "swarm.run", "memory.recall", "memory.write_own", "memory.propose_shared", "memory.apply_shared"]',
      "",
      "[role_agent]",
      'allow = ["memory.recall", "simulation.append_turn"]',
      'deny = ["files.patch_protected", "external_swarm.run"]',
      ""
    ].join("\n"),
    "utf8"
  );
}

async function runCommand(args: readonly string[]): Promise<CliEnvelope> {
  const program = new Command();
  program.exitOverride();
  program.configureOutput({ writeOut: () => undefined, writeErr: () => undefined });
  addAgentTaskCommands(program);

  const stdout = await captureStdout(async () => {
    await program.parseAsync(["node", "novelfabric", ...args], { from: "node" });
  });
  return cliEnvelopeSchema.parse(JSON.parse(stdout.trim()));
}

async function captureStdout(action: () => Promise<void>): Promise<string> {
  const originalWrite = process.stdout.write.bind(process.stdout);
  let stdout = "";
  process.stdout.write = (chunk: string | Uint8Array) => {
    stdout += typeof chunk === "string" ? chunk : Buffer.from(chunk).toString("utf8");
    return true;
  };
  try {
    await action();
    return stdout;
  } finally {
    process.stdout.write = originalWrite;
  }
}

function fakePiSdkModuleForCliTest(input: {
  readonly outputText: string;
  readonly emitModelOutput?: boolean;
}): PiSdkAgentSessionModule {
  let emit: (event: unknown) => void = () => undefined;
  const messages: unknown[] = [];
  return {
    createAgentSession: () =>
      Promise.resolve({
        session: {
          sessionId: "sdk-cli-session",
          sessionFile: "/tmp/novelfabric-sdk-cli-session.jsonl",
          messages,
          getLastAssistantText() {
            return input.outputText;
          },
          subscribe(listener) {
            emit = listener;
            return () => undefined;
          },
          prompt() {
            if (input.emitModelOutput !== false) {
              emit({ type: "model_output", text: input.outputText });
            } else {
              messages.push({
                role: "assistant",
                content: [{ type: "text", text: input.outputText }]
              });
            }
            return Promise.resolve();
          },
          dispose() {
            return undefined;
          }
        }
      }),
    AuthStorage: {
      create(authPath) {
        return { authPath };
      }
    },
    ModelRegistry: {
      create() {
        return {
          raw: { registry: true },
          find(provider, modelId) {
            return { provider, modelId };
          }
        };
      }
    },
    SettingsManager: {
      create(cwd, agentDir) {
        return { cwd, agentDir };
      }
    },
    SessionManager: {
      create(cwd, sessionDir) {
        return { cwd, sessionDir };
      },
      inMemory(cwd) {
        return { cwd };
      }
    },
    DefaultResourceLoader: class {
      async reload(): Promise<void> {
        await Promise.resolve();
      }
    },
    defineTool(tool) {
      return tool;
    }
  };
}
