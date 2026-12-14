#!/usr/bin/env node
/**
 * Register the account-change-v1.1 circuit with the Lemma workers API.
 *
 * Pipeline: pre-flight checks → Pinata upload (WASM + zkey + vkey) → Lemma circuits.register
 *
 * The vkey is required by both server-side verification paths:
 * workers `POST /v1/proofs/verify` and `@lemmaoracle/verify` resolve
 * `artifact.location.vkey` to fetch the Groth16 verification key — a
 * circuit registered without it verifies nothing.
 *
 * Circuits are insert-only in the registry (a circuitId cannot be
 * re-pointed at new artifacts), so every interface change gets its own
 * circuitId. `account-change-v1` keeps the v1.0 artifacts (18 public
 * signals); this script registers the v1.1 interface (16 public signals,
 * issue #1244) as `account-change-v1.1`. Three pre-flight checks keep a
 * registration from being wasted on the wrong build:
 *
 *   - the local vkey must have `nPublic` = 16 (a stale v1.0 build has 18);
 *   - the Cauldron evidence (`*.attestation.cbor`, `*.pcrs.json`) must sit
 *     next to the zkey — Cauldron writes the three files together only
 *     after the Nitro attestation verifies, so a zkey without them did not
 *     come out of an approved enclave;
 *   - the circuitId must not be registered yet.
 *
 * Usage:  npx tsx scripts/register-circuit.ts
 *
 * Requires (environment, or packages/account-change/.env):
 *   LEMMA_API_KEY, PINATA_API_KEY, PINATA_SECRET_API_KEY
 * Optional: LEMMA_API_BASE (defaults to the production API).
 */
import { create, circuits } from "@lemmaoracle/sdk";
import type { LemmaClient, CircuitMeta, CircuitVerifier } from "@lemmaoracle/spec";
import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PKG_ROOT = path.resolve(__dirname, "..");

dotenv.config({ path: path.join(PKG_ROOT, ".env") });

const LEMMA_API_KEY = process.env.LEMMA_API_KEY;
const LEMMA_API_BASE = process.env.LEMMA_API_BASE;
const PINATA_API_KEY = process.env.PINATA_API_KEY;
const PINATA_SECRET_API_KEY = process.env.PINATA_SECRET_API_KEY;

const DEFAULT_API_BASE = "https://workers.lemma.workers.dev";

const CIRCUIT_ID = "account-change-v1.1";
const SCHEMA = "passthrough-v1";

/** v1.1: 4 outputs + 12 public inputs (README「Public signal order」). */
const EXPECTED_PUBLIC_SIGNALS = 16;

/** The 12 public inputs, in `main { public [...] }` order (outputs are not listed). */
const PUBLIC_INPUTS: ReadonlyArray<string> = [
  "registryRoot",
  "credentialCommitment",
  "requiredRoleHash",
  "vendorId",
  "oldAccountAtRest",
  "isFirst",
  "audienceHash",
  "requestReceivedAt",
  "challengeId",
  "challengeIssuedAt",
  "challengeExpiresAt",
  "policyHash",
];

const WASM_PATH = path.join(
  PKG_ROOT,
  "circuits",
  "build",
  "account-change_js",
  "account-change.wasm",
);
const ZKEY_PATH = path.join(PKG_ROOT, "circuits", "build", "account-change_final.zkey");
const VKEY_PATH = path.join(PKG_ROOT, "circuits", "build", "account-change_vkey.json");
/** Written by `cauldron phase2` next to the final zkey, only after verification passes. */
const ATTESTATION_PATH = `${ZKEY_PATH}.attestation.cbor`;
const PCRS_PATH = `${ZKEY_PATH}.pcrs.json`;

type PinataResponse = Readonly<{ IpfsHash: string; PinSize: number }>;

const uploadToPinata = (filePath: string, fileName: string): Promise<string> => {
  const formData = new FormData();
  formData.append("file", new Blob([fs.readFileSync(filePath)]), fileName);
  formData.append(
    "pinataMetadata",
    JSON.stringify({
      name: fileName,
      keyvalues: { project: "lemma-account-change", circuit: CIRCUIT_ID },
    }),
  );
  formData.append("pinataOptions", JSON.stringify({ cidVersion: 0 }));

  return fetch("https://api.pinata.cloud/pinning/pinFileToIPFS", {
    method: "POST",
    headers: {
      pinata_api_key: PINATA_API_KEY!,
      pinata_secret_api_key: PINATA_SECRET_API_KEY!,
    },
    body: formData,
  })
    .then((res) =>
      res.ok ? res.json() : Promise.reject(new Error(`Pinata upload failed: ${res.status}`)),
    )
    .then((data) => `ipfs://${(data as PinataResponse).IpfsHash}`);
};

const OFFCHAIN_VERIFIER: CircuitVerifier = { type: "offchain", alg: "groth16-bn254-snarkjs" };

const buildCircuitMeta = (wasmUrl: string, zkeyUrl: string, vkeyUrl: string): CircuitMeta => ({
  circuitId: CIRCUIT_ID,
  schema: SCHEMA,
  description:
    "Bank-account change proof (ProofGate), interface v1.1 — proves a pre-registered, role-holding vendor representative approved this old-to-new account change for this verifier and challenge. Account fingerprints, the bank-evidence hash and the request digest are private; the proof publishes a challenge-bound audit value (auditRef) instead. 16 public signals (4 outputs + 12 inputs). Phase 2 ran in AWS Nitro Enclaves (Cauldron).",
  inputs: [...PUBLIC_INPUTS],
  verifiers: [OFFCHAIN_VERIFIER],
  artifact: { location: { type: "ipfs", wasm: wasmUrl, zkey: zkeyUrl, vkey: vkeyUrl } },
});

const requireEnv = (): Promise<void> =>
  LEMMA_API_KEY && PINATA_API_KEY && PINATA_SECRET_API_KEY
    ? Promise.resolve()
    : Promise.reject(
        new Error(
          "Missing env vars. Set LEMMA_API_KEY, PINATA_API_KEY, PINATA_SECRET_API_KEY (environment or packages/account-change/.env)",
        ),
      );

const requireArtifacts = (): Promise<void> =>
  fs.existsSync(WASM_PATH) && fs.existsSync(ZKEY_PATH) && fs.existsSync(VKEY_PATH)
    ? Promise.resolve()
    : Promise.reject(
        new Error(
          "Compiled circuit not found (wasm/zkey/vkey). Run `npm run build` in packages/account-change/circuits first.",
        ),
      );

/** A stale v1.0 build (18 public signals) must never be registered under the v1.1 id. */
const requireV11Vkey = (): Promise<void> => {
  const nPublic = (JSON.parse(fs.readFileSync(VKEY_PATH, "utf8")) as { nPublic?: unknown }).nPublic;
  return nPublic === EXPECTED_PUBLIC_SIGNALS
    ? Promise.resolve()
    : Promise.reject(
        new Error(
          `The local vkey has nPublic = ${String(nPublic)}, but ${CIRCUIT_ID} has ${EXPECTED_PUBLIC_SIGNALS} public signals. ` +
            "The build directory holds another version of the circuit — rebuild (`npm run build` in circuits/) from this source first.",
        ),
      );
};

/** The zkey must be the one an approved enclave produced (see packages/cauldron). */
const requireCauldronEvidence = (): Promise<void> =>
  fs.existsSync(ATTESTATION_PATH) && fs.existsSync(PCRS_PATH)
    ? Promise.resolve()
    : Promise.reject(
        new Error(
          "No Cauldron evidence next to the zkey (account-change_final.zkey.attestation.cbor / .pcrs.json). " +
            "Phase 2 must run through `cauldron phase2` (build.sh does) and pass attestation verification — " +
            "a locally contributed zkey is for tests only and must not be registered.",
        ),
      );

/** Circuits are insert-only: stop before uploading when the id is already taken. */
const requireUnregistered = (): Promise<void> =>
  fetch(
    `${(LEMMA_API_BASE ?? DEFAULT_API_BASE).replace(/\/+$/, "")}/v1/circuits/${encodeURIComponent(CIRCUIT_ID)}`,
  ).then((res) =>
    res.status === 404
      ? Promise.resolve()
      : res.ok
        ? Promise.reject(
            new Error(
              `${CIRCUIT_ID} is already registered. Circuits are immutable — a new build needs a new circuitId.`,
            ),
          )
        : Promise.reject(
            new Error(`Could not check whether ${CIRCUIT_ID} is registered: HTTP ${res.status}`),
          ),
  );

const createLemmaClient = (): LemmaClient =>
  create(
    LEMMA_API_BASE
      ? { apiKey: LEMMA_API_KEY!, apiBase: LEMMA_API_BASE }
      : { apiKey: LEMMA_API_KEY! },
  );

const main = async (): Promise<void> => {
  console.log(`📝 Registering ${CIRCUIT_ID} circuit...`);
  await requireEnv();
  await requireArtifacts();
  await requireV11Vkey();
  await requireCauldronEvidence();
  await requireUnregistered();

  console.log("1. Uploading artifacts to IPFS (Pinata)...");
  const [wasmUrl, zkeyUrl, vkeyUrl] = await Promise.all([
    uploadToPinata(WASM_PATH, `${CIRCUIT_ID}.wasm`),
    uploadToPinata(ZKEY_PATH, `${CIRCUIT_ID}_final.zkey`),
    uploadToPinata(VKEY_PATH, `${CIRCUIT_ID}_vkey.json`),
  ]);
  console.log(`   wasm → ${wasmUrl}`);
  console.log(`   zkey → ${zkeyUrl}`);
  console.log(`   vkey → ${vkeyUrl}`);

  console.log("2. Registering circuit with Lemma...");
  const client = createLemmaClient();
  const registered = await circuits.register(client, buildCircuitMeta(wasmUrl, zkeyUrl, vkeyUrl));
  console.log(`✅ Registered: ${registered.circuitId} (schema: ${registered.schema})`);
};

main().catch((error: unknown) => {
  console.error("❌", error instanceof Error ? error.message : String(error));
  process.exit(1);
});
