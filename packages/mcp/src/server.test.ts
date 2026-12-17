import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createLemmaMcpServer } from "./server.js";

const API_BASE = "https://workers.lemma.test";
const API_KEY = "lemma-test-api-key";

// The server must report the version in package.json; publish-npm.sh bumps both.
const { version: PACKAGE_VERSION } = JSON.parse(
  readFileSync(new URL("../package.json", import.meta.url), "utf8"),
) as { version: string };

type Pair = Readonly<{ client: Client; close: () => Promise<void> }>;

/** Start a real server on an in-memory transport, as an MCP client would see it. */
const connectServer = async (): Promise<Pair> => {
  const server = createLemmaMcpServer({ apiBase: API_BASE, apiKey: API_KEY });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "lemma-test-client", version: "1.0.0" });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    client,
    close: async () => {
      await client.close();
      await server.close();
    },
  };
};

const proofRecord = {
  verificationId: "vrf_1",
  docHash: "0xabc",
  circuitId: "account-change-v1",
  proof: "secret-proof-bytes",
  inputs: ["1", "2"],
  status: "verified",
  registeredAt: "2026-01-01T00:00:00Z",
};

type Seen = Array<{ url: string; init?: RequestInit }>;

const stubFetch = (response: () => Response, seen: Seen) => {
  const mock = vi.fn(async (url: unknown, init?: RequestInit) => {
    seen.push({ url: String(url), init });
    return response();
  });
  vi.stubGlobal("fetch", mock);
  return mock;
};

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createLemmaMcpServer", () => {
  it("reports the server identity and registers the five lemma tools", async () => {
    const { client, close } = await connectServer();

    expect(client.getServerVersion()).toEqual({
      name: "@lemmaoracle/mcp",
      version: PACKAGE_VERSION,
    });

    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name).sort()).toEqual([
      "lemma_get_circuit",
      "lemma_get_generator",
      "lemma_get_proof_status",
      "lemma_get_schema",
      "lemma_query_verified_attributes",
    ]);
    for (const tool of tools) {
      expect(tool.inputSchema).toBeDefined();
    }

    await close();
  });

  it("serves lemma_get_proof_status through the configured client", async () => {
    const seen: Seen = [];
    stubFetch(() => new Response(JSON.stringify(proofRecord), { status: 200 }), seen);
    const { client, close } = await connectServer();

    const result = await client.callTool({
      name: "lemma_get_proof_status",
      arguments: { verificationId: "vrf_1" },
    });

    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe(`${API_BASE}/v1/proofs/vrf_1`);
    expect(seen[0]?.init?.method).toBe("GET");
    expect((seen[0]?.init?.headers as Readonly<Record<string, string>>)["x-api-key"]).toBe(API_KEY);

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual({
      verificationId: "vrf_1",
      status: "verified",
      circuitId: "account-change-v1",
      docHash: "0xabc",
      registeredAt: "2026-01-01T00:00:00Z",
    });
    const text = (result.content as ReadonlyArray<{ text: string }>)[0]?.text;
    expect(text).toBeDefined();
    expect(JSON.parse(String(text))).toEqual(result.structuredContent);
    expect(String(text)).not.toContain("secret-proof-bytes");

    await close();
  });

  it("encodes the schema id in the upstream request", async () => {
    const seen: Seen = [];
    const schemaMeta = {
      id: "kyc/v1",
      description: "KYC attributes",
      normalize: {
        artifact: { type: "ipfs", wasm: "ipfs://bafywasm", js: "ipfs://bafyjs" },
        hash: "0xhash",
      },
    };
    stubFetch(() => new Response(JSON.stringify(schemaMeta), { status: 200 }), seen);
    const { client, close } = await connectServer();

    const result = await client.callTool({
      name: "lemma_get_schema",
      arguments: { id: "kyc/v1" },
    });

    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe(`${API_BASE}/v1/schemas/kyc%2Fv1`);
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual(schemaMeta);

    await close();
  });

  it("rejects a call that omits a required argument before reaching the API", async () => {
    const seen: Seen = [];
    const fetchMock = stubFetch(
      () => new Response(JSON.stringify(proofRecord), { status: 200 }),
      seen,
    );
    const { client, close } = await connectServer();

    const result = await client.callTool({
      name: "lemma_get_proof_status",
      arguments: {},
    });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.isError).toBe(true);
    const text = (result.content as ReadonlyArray<{ text: string }>)[0]?.text;
    expect(String(text)).toContain("Input validation error");
    expect(String(text)).toContain("verificationId");

    await close();
  });

  it("serves lemma_get_circuit through the configured client", async () => {
    const seen: Seen = [];
    const circuitMeta = {
      circuitId: "account-change-v1",
      schema: "kyc-v1",
      description: "Account change circuit",
      inputs: ["docHash", "birthYear"],
    };
    stubFetch(() => new Response(JSON.stringify(circuitMeta), { status: 200 }), seen);
    const { client, close } = await connectServer();

    const result = await client.callTool({
      name: "lemma_get_circuit",
      arguments: { circuitId: "account-change-v1" },
    });

    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe(`${API_BASE}/v1/circuits/account-change-v1`);
    expect(seen[0]?.init?.method).toBe("GET");
    expect((seen[0]?.init?.headers as Readonly<Record<string, string>>)["x-api-key"]).toBe(API_KEY);

    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual(circuitMeta);
    const text = (result.content as ReadonlyArray<{ text: string }>)[0]?.text;
    expect(JSON.parse(String(text))).toEqual(circuitMeta);

    await close();
  });

  it("serves lemma_get_generator through the doc-generators endpoint", async () => {
    const seen: Seen = [];
    const generatorMeta = {
      generatorId: "kyc-v2",
      schema: "kyc-v1",
      description: "KYC document generator",
      language: "rust",
      source: { type: "url", uri: "https://github.com/lemmaoracle/kyc-generator" },
    };
    stubFetch(() => new Response(JSON.stringify(generatorMeta), { status: 200 }), seen);
    const { client, close } = await connectServer();

    const result = await client.callTool({
      name: "lemma_get_generator",
      arguments: { generatorId: "kyc-v2" },
    });

    expect(seen).toHaveLength(1);
    expect(seen[0]?.url).toBe(`${API_BASE}/v1/doc-generators/kyc-v2`);
    expect(seen[0]?.init?.method).toBe("GET");
    expect((seen[0]?.init?.headers as Readonly<Record<string, string>>)["x-api-key"]).toBe(API_KEY);
    expect(result.isError).toBeUndefined();
    expect(result.structuredContent).toEqual(generatorMeta);

    await close();
  });
});
