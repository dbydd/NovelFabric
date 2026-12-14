import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  appendSimulationTurn,
  buildSimulationContextPack,
  createSimulationSession,
  DEFAULT_SWARM_ROUND_ORDER,
  inspectSimulationSession,
  renderSimulationReport,
  SIMULATION_TURN_PROPOSAL_SCHEMA_VERSION,
  stableJson,
  validateSimulationSession
} from "../../src/simulation/index.js";
import {
  createSwarmTask,
  finalizeSwarmRound,
  planSwarmRound,
  validateSwarmOutput
} from "../../src/swarm/index.js";
import { readWorkspaceFile, writeWorkspaceFile } from "../../src/workspace/files.js";

const VALID_FIXTURE = path.resolve(import.meta.dirname, "../../fixtures/workspaces/valid-basic");

async function appendCapabilityManifestSection(
  workspacePath: string,
  actor: string,
  allow: readonly string[]
): Promise<void> {
  const lines = [
    `\n[${actor}]`,
    `allow = [${allow.map((capability) => `"${capability}"`).join(", ")}]`
  ];
  await fs.appendFile(
    path.join(workspacePath, ".novelfabric/capabilities.toml"),
    `${lines.join("\n")}\n`,
    "utf8"
  );
}

describe("deterministic simulation and swarm services", () => {
  let workspacePath: string;

  beforeEach(async () => {
    workspacePath = await fs.mkdtemp(path.join(os.tmpdir(), "nf-simulation-test-"));
    await fs.cp(VALID_FIXTURE, workspacePath, { recursive: true });
  });

  afterEach(async () => {
    await fs.rm(workspacePath, { recursive: true, force: true });
  });

  it("creates sessions, task packages, validated turns, finalizers, context packs, and reports", async () => {
    const created = await createSimulationSession({
      workspacePath,
      objective: "让 Aria 调查雨城回声",
      timeline: "main",
      actor: "main_agent",
      sessionId: "session-rain-city"
    });
    expect(created.sessionPath).toBe("simulation/sessions/session-rain-city/session.json");
    expect(created.write.auditPath).toMatch(/^\.novelfabric\/audit\/files\//);
    expect(created.session.roundOrder).toEqual(DEFAULT_SWARM_ROUND_ORDER);

    const plan = await planSwarmRound({ workspacePath, session: "session-rain-city", round: 1 });
    expect(plan.plannedTasks.map((task) => task.stage)).toEqual(DEFAULT_SWARM_ROUND_ORDER);
    expect(plan.plannedTasks[0]?.taskPath).toBe(
      "simulation/sessions/session-rain-city/swarm/round-001/tasks/characters.json"
    );

    const task = await createSwarmTask({
      workspacePath,
      session: "session-rain-city",
      round: 1,
      agent: "kp",
      actor: "main_agent"
    });
    expect(task.taskPath).toBe(
      "simulation/sessions/session-rain-city/swarm/round-001/tasks/kp.json"
    );
    expect(task.proposalPath).toBe(
      "simulation/sessions/session-rain-city/swarm/round-001/proposals/kp.json"
    );

    const pendingValidation = await validateSwarmOutput({
      workspacePath,
      artifactPath: task.proposalPath
    });
    expect(pendingValidation.valid).toBe(false);
    expect(pendingValidation.issues.map((issue) => issue.code)).toContain(
      "swarm_output_pending_template"
    );

    await writeWorkspaceFile({
      workspacePath,
      path: task.proposalPath,
      actor: "main_agent",
      content: stableJson({
        schemaVersion: SIMULATION_TURN_PROPOSAL_SCHEMA_VERSION,
        sessionId: "session-rain-city",
        round: 1,
        agent: "kp",
        stage: "kp",
        intent: "kp_adjudication",
        reasoningSummary:
          "KP 依据当前钟楼线索、规则卡与最近 session 记录，推动 Aria 在本轮确认回声源并进入下一幕。",
        actions: [
          {
            kind: "scene-advance",
            text: "Aria 进入钟楼，确认回声来自被封存的时间齿轮。"
          },
          {
            kind: "memory-update",
            text: "记录 KP 已确认钟楼回声与时间齿轮相关，供后续轮次引用。"
          }
        ],
        consistencyChecks: [
          {
            name: "rules",
            status: "PASS",
            summary: "进入钟楼前先确认回声来源，符合现有时间齿轮规则。",
            evidence: ["cards/rules/time-gear.md"]
          },
          {
            name: "timeline",
            status: "PASS",
            summary: "本轮只推进当前调查，不改写既有时间点。",
            evidence: ["timeline/index.json"]
          }
        ],
        summary: "KP 让 Aria 在雨城钟楼发现回声源。",
        action: {
          kind: "scene-advance",
          text: "Aria 进入钟楼，确认回声来自被封存的时间齿轮。"
        },
        citations: ["project.md"],
        evidence: [task.taskPath],
        createdFromTask: task.taskPath
      }),
      reason: "test replaces swarm proposal template"
    });

    const validation = await validateSwarmOutput({
      workspacePath,
      artifactPath: task.proposalPath
    });
    expect(validation.valid).toBe(true);
    expect(validation.agent).toBe("kp");

    const proposalRead = await readWorkspaceFile({ workspacePath, path: task.proposalPath });
    const proposalPayloadRaw: unknown = JSON.parse(proposalRead.content);
    const proposalPayload = proposalPayloadRaw as {
      readonly intent: string;
      readonly reasoningSummary: string;
      readonly actions: readonly {
        readonly kind: string;
        readonly text: string;
      }[];
      readonly consistencyChecks: readonly {
        readonly name: string;
        readonly status: string;
      }[];
    };
    expect(proposalPayload.intent).toBe("kp_adjudication");
    expect(proposalPayload.reasoningSummary).toContain("规则卡");
    expect(proposalPayload.actions).toHaveLength(2);
    expect(proposalPayload.consistencyChecks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "rules", status: "PASS" }),
        expect.objectContaining({ name: "timeline", status: "PASS" })
      ])
    );

    const appended = await appendSimulationTurn({
      workspacePath,
      session: "session-rain-city",
      proposalPath: task.proposalPath,
      actor: "main_agent"
    });
    expect(appended.turnPath).toBe("simulation/turns/session-rain-city/round-001-001-kp.json");
    expect(appended.sessionWrite.auditPath).toMatch(/^\.novelfabric\/audit\/files\//);
    expect(appended.turn.intent).toBe("kp_adjudication");
    expect(appended.turn.reasoningSummary).toContain("钟楼线索");
    expect(appended.turn.actions).toHaveLength(2);
    expect(appended.turn.consistencyChecks).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: "rules", status: "PASS" }),
        expect.objectContaining({ name: "timeline", status: "PASS" })
      ])
    );

    const inspected = await inspectSimulationSession({
      workspacePath,
      session: "session-rain-city"
    });
    expect(inspected.turnCount).toBe(1);
    expect(inspected.nextRound).toBe(2);

    const sessionValidation = await validateSimulationSession({
      workspacePath,
      session: "session-rain-city"
    });
    expect(sessionValidation.valid).toBe(true);

    const finalized = await finalizeSwarmRound({
      workspacePath,
      session: "session-rain-city",
      round: 1,
      actor: "main_agent"
    });
    expect(finalized.outputPath).toBe(
      "simulation/sessions/session-rain-city/swarm/round-001/finalize.json"
    );
    expect(finalized.completedStages).toContain("kp");
    expect(finalized.missingStages).toContain("characters");

    await writeWorkspaceFile({
      workspacePath,
      path: "knowledge/graph/facts.json",
      actor: "main_agent",
      content: stableJson({
        facts: [
          {
            id: "fact-rain-city",
            summary: "雨城钟楼隐藏被封存的时间齿轮。"
          }
        ]
      }),
      reason: "test knowledge evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "agents/kp/soul.md",
      actor: "main_agent",
      content: "# KP Soul\n\n维护规则与节奏，记录钟楼异动。\n",
      reason: "test agent soul evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "cards/characters/aria.md",
      actor: "main_agent",
      content: "# Aria\n\n调查员，擅长追踪回声。\n",
      reason: "test character card evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "cards/rules/time-gear.md",
      actor: "main_agent",
      content: "# 时间齿轮规则\n\n进入钟楼前必须确认回声源。\n",
      reason: "test rule card evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "cards/world/rain-city.md",
      actor: "main_agent",
      content: "# 雨城\n\n钟楼深处埋着封存机关。\n",
      reason: "test world card evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "timeline/branches/main.json",
      actor: "main_agent",
      content: stableJson({
        branch: "main",
        currentTimepoint: "tp-001"
      }),
      reason: "test timeline branch evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "timeline/timepoints/main/scene-001.json",
      actor: "main_agent",
      content: stableJson({
        id: "tp-001",
        summary: "Aria 抵达雨城钟楼。"
      }),
      reason: "test timeline timepoint evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "memory/global/shared-note.md",
      actor: "main_agent",
      content: "# Shared memory\n\n雨城调查进入钟楼阶段。\n",
      reason: "test shared memory evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "memory/agents/kp/private-note.md",
      actor: "main_agent",
      content: "# KP memory\n\nKP 记录回声来自时间齿轮。\n",
      reason: "test authorized agent memory evidence"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "memory/agents/characters/private-note.md",
      actor: "main_agent",
      content: "# Character memory\n\n未经授权的角色私有记忆。\n",
      reason: "test unauthorized memory should stay private"
    });

    await appendCapabilityManifestSection(workspacePath, "main_agent", [
      "simulation.context_pack_as_agent.kp"
    ]);

    const contextPack = await buildSimulationContextPack({
      workspacePath,
      session: "session-rain-city",
      agent: "kp",
      actor: "main_agent",
      relevantEntities: ["Aria", "雨城钟楼"]
    });
    expect(contextPack.outputPath).toBe("simulation/context-packs/session-rain-city/kp.json");
    expect(contextPack.turnCount).toBe(1);

    const contextRead = await readWorkspaceFile({ workspacePath, path: contextPack.outputPath });
    const contextPayloadRaw: unknown = JSON.parse(contextRead.content);
    const contextPayload = contextPayloadRaw as {
      readonly currentTimeline: string;
      readonly relevantEntities: readonly string[];
      readonly recentSessionEvidence: {
        readonly sessionManifest: {
          readonly path: string;
          readonly turnCount: number;
        };
        readonly recentTurns: readonly {
          readonly path: string;
          readonly agent: string;
          readonly summary: string;
        }[];
      };
      readonly knowledgeEvidence: readonly {
        readonly path: string;
        readonly excerpt: string;
      }[];
      readonly authorizedMemoryEvidence: readonly {
        readonly path: string;
        readonly excerpt: string;
        readonly scope: string;
      }[];
      readonly agentSoulEvidence:
        | {
            readonly path: string;
            readonly hash: string;
            readonly excerpt: string;
          }
        | {
            readonly path: string;
            readonly missing: true;
          };
      readonly cardEvidence: readonly {
        readonly path: string;
        readonly excerpt: string;
      }[];
      readonly timelineEvidence: readonly {
        readonly path: string;
        readonly excerpt: string;
      }[];
    };
    expect(contextPayload.currentTimeline).toBe("main");
    expect(contextPayload.relevantEntities).toEqual(["Aria", "雨城钟楼"]);
    expect(contextPayload.recentSessionEvidence.sessionManifest.path).toBe(
      "simulation/sessions/session-rain-city/session.json"
    );
    expect(contextPayload.recentSessionEvidence.sessionManifest.turnCount).toBe(1);
    expect(contextPayload.recentSessionEvidence.recentTurns).toHaveLength(1);
    expect(contextPayload.recentSessionEvidence.recentTurns[0]).toMatchObject({
      agent: "kp",
      summary: "KP 让 Aria 在雨城钟楼发现回声源。"
    });
    const knowledgeFact = contextPayload.knowledgeEvidence.find(
      (item) => item.path === "knowledge/graph/facts.json"
    );
    expect(knowledgeFact?.excerpt).toContain("时间齿轮");

    const globalMemory = contextPayload.authorizedMemoryEvidence.find(
      (item) => item.path === "memory/global/shared-note.md"
    );
    expect(globalMemory?.scope).toBe("global");
    expect(globalMemory?.excerpt).toContain("钟楼阶段");

    const agentMemory = contextPayload.authorizedMemoryEvidence.find(
      (item) => item.path === "memory/agents/kp/private-note.md"
    );
    expect(agentMemory?.scope).toBe("agent");
    expect(agentMemory?.excerpt).toContain("时间齿轮");
    expect(contextPayload.authorizedMemoryEvidence).not.toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "memory/agents/characters/private-note.md" })
      ])
    );
    expect(contextPayload.agentSoulEvidence.path).toBe("agents/kp/soul.md");
    if ("missing" in contextPayload.agentSoulEvidence) {
      throw new Error("Expected kp soul evidence to exist.");
    }
    expect(contextPayload.agentSoulEvidence.excerpt).toContain("维护规则与节奏");
    expect(contextPayload.cardEvidence).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "cards/characters/aria.md" }),
        expect.objectContaining({ path: "cards/rules/time-gear.md" }),
        expect.objectContaining({ path: "cards/world/rain-city.md" })
      ])
    );
    expect(contextPayload.timelineEvidence).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "timeline/index.json" }),
        expect.objectContaining({ path: "timeline/branches/main.json" }),
        expect.objectContaining({ path: "timeline/timepoints/main/scene-001.json" })
      ])
    );
    expect(contextRead.content).not.toContain("未经授权的角色私有记忆");

    const report = await renderSimulationReport({
      workspacePath,
      session: "session-rain-city",
      actor: "main_agent"
    });
    expect(report.outputPath).toBe("reports/simulation-session-rain-city.md");
    expect(report.turnCount).toBe(1);
  });

  it("detects stale turn hashes during session validation", async () => {
    const created = await createSimulationSession({
      workspacePath,
      objective: "验证 hash",
      timeline: "main",
      actor: "main_agent",
      sessionId: "session-stale-turn"
    });
    expect(created.session.id).toBe("session-stale-turn");

    const task = await createSwarmTask({
      workspacePath,
      session: "session-stale-turn",
      round: 1,
      agent: "characters",
      actor: "main_agent"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: task.proposalPath,
      actor: "main_agent",
      content: stableJson({
        schemaVersion: SIMULATION_TURN_PROPOSAL_SCHEMA_VERSION,
        sessionId: "session-stale-turn",
        round: 1,
        agent: "characters",
        stage: "characters",
        intent: "character_decision",
        reasoningSummary: "角色基于当前调查目标记录关键线索，并为后续系统角色提供可追溯依据。",
        actions: [{ kind: "role-action", text: "角色记录线索，并保留可追溯调查摘要。" }],
        consistencyChecks: [
          {
            name: "ooc",
            status: "PASS",
            summary: "角色行动保持在调查者职责边界内，没有越权获得额外知识。",
            evidence: [task.taskPath]
          }
        ],
        summary: "角色完成行动。",
        action: { kind: "role-action", text: "角色记录线索。" },
        citations: [],
        evidence: [task.taskPath]
      })
    });
    const appended = await appendSimulationTurn({
      workspacePath,
      session: "session-stale-turn",
      proposalPath: task.proposalPath,
      actor: "main_agent"
    });
    await fs.appendFile(path.join(workspacePath, appended.turnPath), "\n", "utf8");

    const validation = await validateSimulationSession({
      workspacePath,
      session: "session-stale-turn"
    });
    expect(validation.valid).toBe(false);
    expect(validation.issues.map((issue) => issue.code)).toContain("simulation_turn_hash_mismatch");
  });

  it("returns an explicit missing marker when the target agent soul file is absent", async () => {
    await createSimulationSession({
      workspacePath,
      objective: "缺失 soul 标记",
      timeline: "main",
      actor: "main_agent",
      sessionId: "session-missing-soul"
    });
    await appendCapabilityManifestSection(workspacePath, "main_agent", [
      "simulation.context_pack_as_agent.kp"
    ]);

    const contextPack = await buildSimulationContextPack({
      workspacePath,
      session: "session-missing-soul",
      agent: "kp",
      actor: "main_agent"
    });
    const read = await readWorkspaceFile({ workspacePath, path: contextPack.outputPath });
    const parsedRaw: unknown = JSON.parse(read.content);
    const parsed = parsedRaw as {
      readonly agentSoulEvidence: {
        readonly path: string;
        readonly missing: true;
      };
    };

    expect(parsed.agentSoulEvidence).toEqual({
      path: "agents/kp/soul.md",
      missing: true
    });
  });

  it("allows explicit capability overrides for building another agent's simulation context pack", async () => {
    await createSimulationSession({
      workspacePath,
      objective: "显式授权跨 agent 上下文",
      timeline: "main",
      actor: "main_agent",
      sessionId: "session-explicit-agent"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "memory/agents/kp/private-note.md",
      actor: "main_agent",
      content: "# KP memory\n\n显式授权后可读。\n",
      reason: "test explicit cross-agent capability"
    });
    await appendCapabilityManifestSection(workspacePath, "main_agent", [
      "simulation.context_pack_as_agent.kp"
    ]);

    const contextPack = await buildSimulationContextPack({
      workspacePath,
      session: "session-explicit-agent",
      agent: "kp",
      actor: "main_agent"
    });
    const read = await readWorkspaceFile({ workspacePath, path: contextPack.outputPath });
    const parsedRaw: unknown = JSON.parse(read.content);
    const parsed = parsedRaw as {
      readonly agent: string;
      readonly authorizedMemoryEvidence: readonly {
        readonly path: string;
        readonly scope: string;
      }[];
    };

    expect(parsed.agent).toBe("kp");
    expect(parsed.authorizedMemoryEvidence).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "memory/agents/kp/private-note.md", scope: "agent" })
      ])
    );
  });

  it("allows actors to build simulation context packs for their own agent only", async () => {
    await createSimulationSession({
      workspacePath,
      objective: "角色自取上下文",
      timeline: "main",
      actor: "main_agent",
      sessionId: "session-own-agent"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "memory/global/shared-note.md",
      actor: "main_agent",
      content: "# Shared memory\n\n所有角色可见。\n",
      reason: "test own agent shared memory"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "memory/agents/kp/private-note.md",
      actor: "main_agent",
      content: "# KP memory\n\n仅 KP 可读。\n",
      reason: "test own agent private memory"
    });
    await appendCapabilityManifestSection(workspacePath, "kp", ["simulation.append_turn"]);

    const contextPack = await buildSimulationContextPack({
      workspacePath,
      session: "session-own-agent",
      agent: "kp",
      actor: "kp"
    });
    const read = await readWorkspaceFile({ workspacePath, path: contextPack.outputPath });
    const parsedRaw: unknown = JSON.parse(read.content);
    const parsed = parsedRaw as {
      readonly agent: string;
      readonly authorizedMemoryEvidence: readonly {
        readonly path: string;
        readonly scope: string;
      }[];
    };

    expect(parsed.agent).toBe("kp");
    expect(parsed.authorizedMemoryEvidence).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ path: "memory/global/shared-note.md", scope: "global" }),
        expect.objectContaining({ path: "memory/agents/kp/private-note.md", scope: "agent" })
      ])
    );
  });

  it("denies unauthorized actors from building another agent's simulation context pack", async () => {
    await createSimulationSession({
      workspacePath,
      objective: "阻止越权读取",
      timeline: "main",
      actor: "main_agent",
      sessionId: "session-denied-agent"
    });
    await writeWorkspaceFile({
      workspacePath,
      path: "memory/agents/kp/private-note.md",
      actor: "main_agent",
      content: "# KP memory\n\n不应被其它 actor 读取。\n",
      reason: "test denied private memory"
    });

    await expect(
      buildSimulationContextPack({
        workspacePath,
        session: "session-denied-agent",
        agent: "kp",
        actor: "role_agent"
      })
    ).rejects.toSatisfy((error: unknown) => {
      const candidate = error as { readonly code?: unknown; readonly message?: unknown };
      return (
        candidate.code === "capability_denied" &&
        typeof candidate.message === "string" &&
        candidate.message.includes("simulation.context_pack_as_agent.kp")
      );
    });

    await expect(
      fs.access(path.join(workspacePath, "simulation/context-packs/session-denied-agent/kp.json"))
    ).rejects.toBeDefined();
  });

  it("bounds simulation context-pack source evidence for large imported sources", async () => {
    const largeSource = `${Array.from({ length: 60 }, (_, index) => `第${(index + 1).toString()}章 章节${(index + 1).toString()}\n调查员抵达旧港，蓝色信标照亮潮湿仓库，关键证词被记录下来。`).join("\n")}\n`;
    await writeWorkspaceFile({
      workspacePath,
      path: "imports/source/large-source.txt",
      actor: "main_agent",
      content: largeSource,
      reason: "test large source import"
    });
    await createSimulationSession({
      workspacePath,
      objective: "Bring main_agent through imports/source/large-source.txt.",
      sourcePath: "imports/source/large-source.txt",
      timeline: "main",
      actor: "main_agent",
      sessionId: "session-large-source"
    });

    const contextPack = await buildSimulationContextPack({
      workspacePath,
      session: "session-large-source",
      agent: "main_agent",
      actor: "main_agent"
    });
    const read = await readWorkspaceFile({ workspacePath, path: contextPack.outputPath });
    const parsedRaw: unknown = JSON.parse(read.content);
    const parsed = parsedRaw as {
      readonly sourceExcerpt: string;
      readonly relevantEntities: readonly string[];
    };
    expect(parsed.sourceExcerpt.length).toBeLessThanOrEqual(2_000);
    expect(parsed.sourceExcerpt).toContain("调查员抵达旧港");
    expect(parsed.relevantEntities).toEqual([]);
  });

  it("fails simulation context-pack creation when a referenced source cannot be read", async () => {
    await createSimulationSession({
      workspacePath,
      objective: "Bring main_agent through imports/source/missing-source.txt.",
      sourcePath: "imports/source/missing-source.txt",
      timeline: "main",
      actor: "main_agent",
      sessionId: "session-missing-source"
    });

    await expect(
      buildSimulationContextPack({
        workspacePath,
        session: "session-missing-source",
        agent: "main_agent",
        actor: "main_agent"
      })
    ).rejects.toMatchObject({ code: "simulation_source_read_failed" });
  });
});
