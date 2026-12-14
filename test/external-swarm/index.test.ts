import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import {
  createOrGetExternalSwarmInference,
  getExternalSwarmInference,
  requireExternalSwarmContext,
  toMcpStructuredResult,
  validateExternalSwarmInference,
  type ExternalContextRequirementsResponse,
  type ExternalSwarmInferenceRequest,
  type ExternalSwarmInferenceResponse
} from "../../src/external-swarm/index.js";
import { readWorkspaceFile } from "../../src/workspace/files.js";

const VALID_FIXTURE = path.resolve(import.meta.dirname, "../../fixtures/workspaces/valid-basic");
const EXTERNAL_SWARM_FIXTURE_DIR = path.resolve(
  import.meta.dirname,
  "../../fixtures/external-swarm"
);
const ACTOR = "external_runner";

describe("external swarm compatibility service", () => {
  let workspacePath: string;

  beforeEach(async () => {
    workspacePath = await fs.mkdtemp(path.join(os.tmpdir(), "nf-external-swarm-test-"));
    await fs.cp(VALID_FIXTURE, workspacePath, { recursive: true });
    await fs.writeFile(
      path.join(workspacePath, ".novelfabric", "capabilities.toml"),
      `[${ACTOR}]\nallow = ["external_swarm.run", "files.write"]\n`,
      "utf8"
    );
  });

  afterEach(async () => {
    await fs.rm(workspacePath, { recursive: true, force: true });
  });

  it("creates frozen-shape artifacts and reads them back", async () => {
    const request = await loadFixtureJson<ExternalSwarmInferenceRequest>(
      "hermes-market-impact.request.json"
    );
    const expected = await loadFixtureJson<ExternalSwarmInferenceResponse>(
      "hermes-market-impact.response.json"
    );
    const response = await createOrGetExternalSwarmInference({
      workspacePath,
      actor: ACTOR,
      request
    });

    expect(response).toEqual(expected);
    expect(response.session_id).toBe(response.inference_id);
    expect(response.artifact_paths.input_items).toHaveLength(1);
    expect(response.artifact_paths.swarm_rounds).toHaveLength(1);
    expect(response.artifact_paths.role_reasoning).toHaveLength(4);
    expect(response.role_reasoning[0]?.status).toBe("pi_runtime_not_invoked_deterministic");

    const globalManifest = await readWorkspaceFile({
      workspacePath,
      path: `external/inferences/${response.inference_id}.json`
    });
    expect(JSON.parse(globalManifest.content)).toMatchObject({
      client_request_id: request.client_request_id,
      response: { inference_id: response.inference_id }
    });

    const readBack = await getExternalSwarmInference({
      workspacePath,
      actor: ACTOR,
      inferenceId: response.inference_id
    });
    expect(readBack).toEqual(response);

    const validation = await validateExternalSwarmInference({
      workspacePath,
      actor: ACTOR,
      inferenceId: response.inference_id
    });
    expect(validation.valid).toBe(true);
    expect(validation.issues).toEqual([]);
  });

  it("reuses client_request_id runs without writing duplicate audit entries", async () => {
    const request = await loadFixtureJson<ExternalSwarmInferenceRequest>(
      "hermes-market-impact.request.json"
    );
    const first = await createOrGetExternalSwarmInference({
      workspacePath,
      actor: ACTOR,
      request
    });
    const auditLineCountAfterFirst = await countAuditLines(workspacePath);

    const second = await createOrGetExternalSwarmInference({
      workspacePath,
      actor: ACTOR,
      request: { ...request, title: "Changed title ignored by idempotent get" }
    });
    const auditLineCountAfterSecond = await countAuditLines(workspacePath);

    expect(second).toEqual(first);
    expect(auditLineCountAfterSecond).toBe(auditLineCountAfterFirst);
  });

  it("returns structuredContent-compatible MCP result wrappers", async () => {
    const request = await loadFixtureJson<ExternalSwarmInferenceRequest>(
      "hermes-market-impact.require-context.json"
    );
    const expectedRequirements = {
      domain: "market-impact",
      title: "Hermes market-impact fixture",
      requirements: [
        {
          key: "entity_cards",
          label: "人物/公司/组织卡",
          question:
            "请提供这次推演涉及的公司、人物、组织或资产卡：它是谁、业务/角色、利益暴露、已知风险、证据来源。",
          required: true,
          suggested_sources: ["OpenAlice market/news tools", "company filings or profile tools"]
        },
        {
          key: "background",
          label: "背景设定",
          question:
            "请提供主体 agent 查到的背景设定：为什么这些材料要放在同一场景里推演、近期上下文、关键因果假设。",
          required: true,
          suggested_sources: ["OpenAlice news archive", "market data context"]
        },
        {
          key: "worldview",
          label: "世界观/市场机制",
          question:
            "请提供推演世界观：市场机制、政策/地缘/行业约束、哪些规则在这个场景里必须保持一致。",
          required: false,
          suggested_sources: ["Alice macro/economy tools", "agent research notes"]
        },
        {
          key: "research_notes",
          label: "主体 agent 研究笔记",
          question: "请提供主体 agent 已经整理的研究笔记、疑点、需要 NovelFabric 重点检验的假设。",
          required: false,
          suggested_sources: ["workspace markdown notes", "inbox/user instructions"]
        }
      ],
      missing_required_keys: ["entity_cards", "background"],
      is_ready: false
    } satisfies ExternalContextRequirementsResponse;
    const requirements = await requireExternalSwarmContext({
      workspacePath,
      actor: ACTOR,
      request
    });
    const mcp = toMcpStructuredResult(requirements);

    expect(requirements).toEqual(expectedRequirements);
    expect(mcp.structuredContent).toEqual(requirements);
    expect(mcp.content[0].type).toBe("text");
    expect(JSON.parse(mcp.content[0].text)).toEqual(requirements);
  });
});

async function loadFixtureJson<T>(fileName: string): Promise<T> {
  return JSON.parse(
    await fs.readFile(path.join(EXTERNAL_SWARM_FIXTURE_DIR, fileName), "utf8")
  ) as T;
}

async function countAuditLines(workspacePath: string): Promise<number> {
  const auditDir = path.join(workspacePath, ".novelfabric", "audit", "files");
  const entries = await fs.readdir(auditDir).catch(() => [] as string[]);
  let count = 0;
  for (const entry of entries) {
    if (!entry.endsWith(".jsonl")) continue;
    const content = await fs.readFile(path.join(auditDir, entry), "utf8");
    count += content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0).length;
  }
  return count;
}
