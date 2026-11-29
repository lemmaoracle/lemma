/**
 * @lemmaoracle/spec — Authoritative interface types shared by SDK and Workers.
 * MUST remain identical (or semver-compatible) across both repositories.
 *
 * Whitepaper reference: §2, §3, §4.
 */

/* ── Client ────────────────────────────────────────────────────────── */

export type LemmaClientConfig = Readonly<{
  apiBase?: string;
  apiKey?: string;
  defaultChainId?: number; // Default chain ID for operations (optional)
}>;

export type LemmaClient = Readonly<{
    apiBase: string;
    apiKey?: string;
    defaultChainId?: number;
    fetcher?: typeof fetch;
  }>;

/* ── Schema / Circuit / Generator metadata ─────────────────────────── */

export type SchemaMeta = Readonly<{
  id: string;
  description?: string;
  normalize: NormalizeArtifact;
  [k: string]: unknown;
}>;

export type NormalizeArtifact = Readonly<{
  artifact: {
    readonly type: "ipfs" | "https";
    readonly wasm: string;
    readonly js: string; // wasm-bindgen JS shim URL (required for instantiation)
  };
  hash: string;
  abi?: {
    readonly raw: Record<string, string>;
    readonly norm: Record<string, string>;
  };
}>;

export type CircuitArtifactLocation = Readonly<{
  type: "ipfs" | "https";
  wasm: string;
  zkey: string;
  vkey?: string;
}>;

/**
 * Artifacts for a WHIR-KoalaBear (KoalaBear field) circuit, used with the
 * `whir-koalabear-solwhir` ProofAlgId.
 *
 * WHIR provides transparent-setup, post-quantum proofs with an EVM-native
 * Solidity verifier (sol-whir). Unlike Groth16 (which needs trusted setup
 * per circuit) or STARKs (which need an SNARK wrap for on-chain use),
 * WHIR verifies directly on EVM — making it the first post-quantum
 * ZK proof system with a true automatic Solidity verifier generation pipeline.
 *
 * Artifacts:
 * - `wasm` — compiled WASM module (wasm-bindgen) for prover/verifier
 * - `params` — WHIR verification key / PCS parameters (serialised)
 * - `solidityVerifier` — path to the generated Solidity Verifier.sol (Foundry)
 */
export type WhirCircuitArtifactLocation = Readonly<{
  type: "ipfs" | "https" | "cidv0";
  wasm: string;
  params: string;
  solidityVerifier?: string;
}>;

export type ProofAlgId =
  | "groth16-bn254-snarkjs" // snarkjs — pA/pB/pC + uint[N] pubSignals
  | "whir-koalabear-solwhir"; // WHIR over KoalaBear — post-quantum, transparent setup, EVM-native verifier

export type CircuitVerifier = Readonly<{
  type: "onchain" | "offchain";
  address?: string;
  chainId?: number;
  alg?: ProofAlgId; // ← これだけ
  [k: string]: unknown;
}>;

export type CircuitMeta = Readonly<{
  circuitId: string;
  schema: string;
  description?: string;
  inputs?: ReadonlyArray<string>;
  verifiers?: ReadonlyArray<CircuitVerifier>;
  artifact?: Readonly<{
    location: CircuitArtifactLocation | WhirCircuitArtifactLocation;
  }>;
  [k: string]: unknown;
}>;

export type GeneratorMeta = Readonly<{
  generatorId: string;
  schema: string;
  description?: string;
  language?: string;
  source?: Readonly<{ type: "url"; uri: string }>;
  inputsSpec?: Readonly<Record<string, unknown>>;
  outputsSpec?: Readonly<Record<string, unknown>>;
  [k: string]: unknown;
}>;

/* ── Document registration ─────────────────────────────────────────── */

export type CommitmentScheme = "poseidon" | "poseidon2" | "rescue-prime" | "sha256-placeholder";

export type DocumentCommitments = Readonly<{
  scheme: CommitmentScheme;
  root: string;
  leaves: ReadonlyArray<string>;
  randomness: string; // bytes32 hex - blinding factor for hiding property
}>;

/**
 * Inclusion proof for a single leaf within an accumulator.
 *
 * For tree-based accumulators (Poseidon Merkle, Verkle, etc.)
 * `siblings[i]` is the co-path hash at depth i and
 * `indices[i]` encodes position (0 = left, 1 = right for binary trees).
 */
export type InclusionProof = Readonly<{
  siblings: ReadonlyArray<string>;
  indices: ReadonlyArray<number>;
}>;

/**
 * The pre-image components that were hashed to produce a single leaf.
 * Scheme-agnostic: any commitment scheme produces leaves from (name, value, blinding).
 */
export type LeafPreimage = Readonly<{
  /** Attribute name (original string, e.g. "task_bucket") */
  name: string;
  /** Attribute value (original type preserved: string or number) */
  value: string | number;
  /** name  encoded as a field element / hash input (hex) */
  nameHash: string;
  /** value encoded as a field element / hash input (hex) */
  valueHash: string;
  /** Blinding / randomness encoded as a field element / hash input (hex) */
  blindingHash: string;
}>;

export type Revocation = Readonly<{
  scheme?: string;
  root: string;
  [k: string]: unknown;
}>;

export type IssuerSignature = Readonly<{
  format: "bbs+" | "opaque";
  payload: string;
  issuerId: string;
}>;

export type OnchainHook = Readonly<{
  chainId: number;
  address: string;
  method: string;
  mode?: "after-registry";
  payload?: "registry-public-inputs";
  [k: string]: unknown;
}>;

export type RegisterDocumentRequest = Readonly<{
  /**
   * Optional. When omitted (or empty), the server stores the document under
   * the registered identity-normalize schema `passthrough-v1` — i.e. input
   * normalized to itself. Provide a schema only when the document needs
   * typed normalization or schema-keyed consumers.
   */
  schema?: string;
  docHash: string;
  cid: string;
  /** Issuer identifier (DID, address, or any string). Hashed to bytes32 via keccak256 for on-chain storage. */
  issuerId: string;
  /** Subject/holder identifier (DID, address, or any string). Hashed to bytes32 via keccak256 for on-chain storage. */
  subjectId: string;
  chainId?: number; // Primary chain for document registration (optional)
  attributes?: Readonly<Record<string, unknown>>;
  commitments: DocumentCommitments;
  revocation: Revocation;
  signature?: IssuerSignature;
  hooks?: ReadonlyArray<OnchainHook>;
}>;

export type RegisterDocumentResponse = Readonly<{
  status: "registered";
  docHash: string;
  [k: string]: unknown;
}>;

/**
 * Public registration record returned by `GET /v1/documents/:docHash`.
 *
 * A third party holding a docHash must be able to confirm that the document was
 * registered and has not been altered. Without `status`, the caller cannot tell a
 * registered document from an unregistered one — the AI業務日報 verification page
 * branches on it, and today shows a registered report as "awaiting verification".
 *
 * status:
 *   - `registered` — recorded in Lemma (off-chain)
 *   - `anchored`   — a confirmed on-chain transaction exists
 *   - `pending`    — an on-chain write was intended but no transaction is confirmed yet
 *
 * A document is never reported as `anchored` without a transaction hash to point at:
 * claiming it is on-chain when nobody can check the transaction is the same as
 * showing a ✓ nobody can verify.
 */
export type GetDocumentResponse = Readonly<{
  docHash: string;
  schemaId: string;
  issuerId: string;
  subjectId: string;
  commitmentRoot: string;
  chainId?: number;
  status: "registered" | "anchored" | "pending";
  onchainTxHash?: string | null;
  registeredAt: string;
}>;

/* ── Counters ───────────────────────────────────────────────────────── */

/**
 * GET /v1/verification-count (V) and GET /v1/document-count (I / N).
 *
 * Both are public and both are totals. V counts only verifications that
 * succeeded: the endpoints that produce it are unauthenticated, and a figure
 * anyone can pad from outside is not one that can be published or anchored.
 */
export type CountResponse = Readonly<{
  count: number;
}>;

/**
 * GET /v1/documents/stats — issuance for the caller's own scope.
 *
 * The scope is resolved from the API key, never from a parameter: a scope the
 * caller can name is a scope they can snoop.
 */
export type DocumentStatsResponse = Readonly<{
  scopeId: string;
  total: number;
  bySchema: ReadonlyArray<Readonly<{ schemaId: string; count: number }>>;
}>;

/* ── Dataset feeds (verified public-data API) ────────────────────────── */

/**
 * Provenance block on a proof-variant dataset response.
 *
 * `contentHash` is the SHA-256 of the canonical JSON of `data` (keys sorted,
 * LF, no trailing newline, UTF-8). A client re-hashes `data` and compares it —
 * fetching the dataset is itself the minimal verification act.
 *
 * `docHash`, `registeredAt`, `verifyUrl` are optional: a freshly fetched
 * snapshot whose Lemma document registration is still pending is served anyway
 * (freshness first), carrying only `contentHash` until registration completes.
 *
 * `verifyUrl` resolves to GET /v1/documents/{docHash} — the public registration
 * record (issuer, registered-at, revocation status), not a per-document page.
 */
export type DataProvenance = Readonly<{
  contentHash: string;
  issuerId: string;
  snapshotAt: string;
  docHash?: string;
  registeredAt?: string;
  verifyUrl?: string;
}>;

/**
 * GET /v1/suites/feeds/{dataset}/latest        — proof variant (provenance present)
 * GET /v1/suites/feeds/{dataset}/latest/plain  — plain variant (no provenance)
 *
 * A verified-provenance public dataset served under the feeds suite. `data` and
 * `source` are byte-identical across both variants; only `provenance` differs,
 * so the two form an A/B pair. The proof variant re-verifies the snapshot's
 * proofs on each read (served no-cache), which is what advances the public
 * verification counter for this dataset's source.
 *
 * `source.attribution` is always present: the upstream licence requires the
 * attribution to travel with every copy, so it is guaranteed on the wire.
 */
export type DatasetResponse = Readonly<{
  dataset: string;
  range: Readonly<{ from: string; to: string }>;
  data: ReadonlyArray<Readonly<Record<string, unknown>>>;
  source: Readonly<{ url: string; attribution: string; license: string }>;
  provenance?: DataProvenance;
}>;

/* ── Proofs ─────────────────────────────────────────────────────────── */

export type SelectiveDisclosure = Readonly<{
  format: "bbs+" | "opaque";
  attributes: Readonly<Record<string, unknown>>;
  proof: string;
  /** Issuer BLS12-381 public key (hex). Required for BBS+ proof verification. */
  publicKey: string;
  /** Indexes of disclosed messages within the original signed message array. */
  indexes: ReadonlyArray<number>;
  /** Total number of messages in the original BBS+ signature. */
  count: number;
  /** Header bytes used during BBS+ signing (hex). */
  header: string;
  /**
   * Optional access condition. When set, callers must supply a valid ZK proof
   * satisfying this circuit to read the selective disclosure data.
   */
  condition?: Readonly<{ circuitId: string }>;
}>;

export type SubmitProofRequest = Readonly<{
  docHash?: string;
  circuitId: string;
  proof: string;
  inputs: ReadonlyArray<string>;
  chainId?: number; // Target chain for on-chain verification (optional)
  disclosure?: SelectiveDisclosure;
  onchain?: boolean;
}>;

/**
 * Server-side verification obligations for multi-proof documents:
 *
 * When a document has multiple proofs (e.g., content proof + listing-binding-v2
 * proof), the server MUST verify that shared public inputs are consistent
 * across all proofs for the same docHash. Specifically:
 *
 * - The `commitment` public input in a content proof MUST equal the
 *   `commitment` public input in the listing-binding-v2 proof for the same
 *   docHash.
 *
 * - For listing-binding-v2, the server MUST verify that `listingRoot`
 *   (public input) matches Poseidon5(schemaId, commitment, priceUsdc, orgDid,
 *   salt) using the public inputs from the proof.
 *
 * - For org-identity-v1, the server SHOULD reject stale timestamps
 *   (e.g., timestamp older than 24 hours) and duplicate commitmentHashes
 *   to prevent replay.
 *
 * - For listing-binding-v2, the server MUST verify that the `(orgDid, memberRoot)`
 *   pair matches a registered org-identity-v1 commitment for a DNS-verified
 *   domain. Without this check, any seller can mint a random orgSecret,
 *   derive orgDid = Poseidon1(orgSecret), build a self-membership tree, and
 *   produce a valid listing-binding-v2 proof claiming institutional backing.
 *
 * These obligations are normative — clients that bypass the SDK and call
 * the API directly can submit proofs with inconsistent public inputs unless
 * the server enforces these checks.
 */

export type SubmitProofResponse = Readonly<{
  status: "received" | "verified" | "onchain-verified" | "rejected";
  verificationId: string;
  [k: string]: unknown;
}>;

/**
 * Proof record returned by `GET /v1/proofs/{verificationId}` and
 * `GET /v1/proofs?docHash=` (legacy compatibility).
 *
 * `verificationId` is the primary lookup key. `docHash` is optional because
 * circuit proofs may be submitted for documents that are not registered as
 * documents. `proof` and `inputs` are returned only to API-key holders;
 * unauthenticated/public queries receive the redacted subset
 * (`status`, `circuitId`, `registeredAt`, `verificationId`, `docHash`).
 */
export type ProofRecord = Readonly<{
  verificationId: string;
  docHash?: string;
  circuitId: string;
  proof?: string;
  inputs?: ReadonlyArray<string>;
  status: string;
  registeredAt: string;
}>;

/* ── Verified attributes query ─────────────────────────────────────── */

export type VerifiedAttributesQueryRequest = Readonly<{
  /** Filter by specific document hash (optional). */
  docHash?: string;
  attributes: ReadonlyArray<
    Readonly<{
      name: string;
      operator?: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "in" | "contains";
      value: unknown;
    }>
  >;
  proof?: Readonly<{ required: boolean; type?: "zk-snark" | "opaque" }>;
  targets?: Readonly<
    {
      schemas?: ReadonlyArray<string>;
      chainIds?: ReadonlyArray<number>;
    } & Record<string, unknown>
  >;
  /**
   * Opt-in disclosure access. Provide a ZK proof satisfying any condition
   * attached to stored disclosures. Without this field, disclosures are
   * never returned (privacy-by-default).
   */
  disclosure?: Readonly<{
    proof: string;
    inputs: ReadonlyArray<string>;
  }>;
  /** Maximum number of results per page (1–200, default 50). */
  limit?: number;
  /** Number of results to skip for pagination (default 0). */
  offset?: number;
}>;

export type VerifiedAttributesQueryResponseItem = Readonly<{
  docHash: string;
  schema: string;
  issuerId: string;
  subjectId: string;
  chainId?: number; // Chain ID for cross-chain source identification
  attributes: Readonly<Record<string, unknown>>;
  proof?: Readonly<
    { status?: string; circuitId?: string; chainId?: number } & Record<string, unknown>
  >;
  disclosure?: SelectiveDisclosure | null;
  /** Present when the caller's proof did not satisfy the stored disclosure condition. */
  disclosureError?: "condition_not_met";
  /**
   * Where the document stands on-chain — same derivation as `GET /v1/documents/{docHash}`.
   * `anchored` always carries `onchainTxHash` (an individual tx, or a submitted bundle's tx);
   * `pending` = a chain write was intended but no tx is confirmed yet;
   * `registered` = recorded in Lemma only.
   */
  anchor: Readonly<{
    status: "anchored" | "pending" | "registered";
    onchainTxHash?: string;
  }>;
}>;

export type VerifiedAttributesQueryResponse = Readonly<{
  results: ReadonlyArray<VerifiedAttributesQueryResponseItem>;
  /** Whether more results exist beyond the current page. */
  hasMore: boolean;
}>;

/* ── Generic error ─────────────────────────────────────────────────── */

export type ErrorResponse = Readonly<{ error: string }>;

/* ── Bazaar product schemas ────────────────────────────────────────── */

/**
 * The four Lemma × x402 Bazaar products. Each ships an input and an output
 * JSON Schema (Draft 2020-12) under `packages/spec/schemas/suites/`.
 *
 *  - product-a — Agent Identity Issuance
 *  - product-b — Inference Attestation API
 *  - product-c — Compliance Bundle (Basic)
 *  - product-d — ZK Proof Sign-in (Proof-as-Auth)
 */
export type BazaarProduct = "product-a" | "product-b" | "product-c" | "product-d";

/** Input/output JSON Schema file pair for a Bazaar product. */
export type BazaarSchemaPair = Readonly<{
  /** Schema file describing the request body. */
  input: string;
  /** Schema file describing the response body. */
  output: string;
}>;

/**
 * Maps each Bazaar product to its input/output JSON Schema file name
 * (relative to `packages/spec/schemas/suites/`). Load a schema with an import
 * attribute, e.g.
 *
 * ```ts
 * import schema from "@lemmaoracle/spec/schemas/suites/product-a-input.json" with { type: "json" };
 * ```
 *
 * TODO(W1): the canonical Bazaar discovery identifier surfaced via
 * `LemmaRouteConfig.schema` (e.g. "inference-attestation-v1") is finalised
 * alongside the 5/20 RouteConfig decision.
 */
export const BAZAAR_SCHEMA_FILES = {
  "product-a": { input: "product-a-input.json", output: "product-a-output.json" },
  "product-b": { input: "product-b-input.json", output: "product-b-output.json" },
  "product-c": { input: "product-c-input.json", output: "product-c-output.json" },
  "product-d": { input: "product-d-input.json", output: "product-d-output.json" },
} as const satisfies Readonly<Record<BazaarProduct, BazaarSchemaPair>>;
