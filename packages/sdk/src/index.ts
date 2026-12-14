/**
 * @lemmaoracle/sdk — Public API surface.
 *
 * Whitepaper §4.11 — API Summary.
 *
 * Note: Natural language query parsing has been extracted to @lemmaoracle/parser.
 */
export { create } from "./client.js";
export { define } from "./schema.js";
export { encrypt, decrypt, digest, derivePublicKey } from "./crypto.js";
export { commit, commitDeep, poseidon, toScalar } from "./commitments.js";
export type { CommitResult, CommitDeepOptions } from "./commitments.js";
export { canonicalSort, canonicalize } from "./canonical.js";
export type { CanonicalOutput } from "./canonical.js";
export type { Json } from "./internal.js";
export { post } from "./http.js";
export { raise } from "./fail.js";
export { prepare, normalize } from "./prepare.js";
export type { PrepareInput } from "./prepare.js";
export type { PrepareOutput } from "./commitments.js";
export type { SchemaDef } from "./schema.js";
export * as disclose from "./disclose.js";
export * as prover from "./prover.js";
export type { ProveOutput } from "./prover.js";
export * as verifier from "./verifier.js";
export type { VerifyInput, VerifyOutput } from "./verifier.js";

export * as documents from "./namespaces/documents.js";
export * as proofs from "./namespaces/proofs.js";
export * as schemas from "./namespaces/schemas.js";
export * as circuits from "./namespaces/circuits.js";
export * as generators from "./namespaces/generators.js";
export * as attributes from "./namespaces/attributes.js";

/* Re-export spec types for convenience */
export type {
  LemmaClient,
  LemmaClientConfig,
  SchemaMeta,
  NormalizeArtifact,
  CircuitMeta,
  CircuitVerifier,
  ProofAlgId,
  GeneratorMeta,
  RegisterDocumentRequest,
  RegisterDocumentResponse,
  SubmitProofRequest,
  SubmitProofResponse,
  SelectiveDisclosure,
  VerifiedAttributesQueryRequest,
  VerifiedAttributesQueryResponse,
  CommitmentScheme,
  DocumentCommitments,
  InclusionProof,
  LeafPreimage,
  Revocation,
  IssuerSignature,
  OnchainHook,
} from "@lemmaoracle/spec";
