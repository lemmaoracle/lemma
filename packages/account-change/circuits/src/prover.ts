/**
 * Prover inputs for AccountChangeV1 (ProofGate · GENIAC v1.1).
 *
 * Turns the pieces a prover actually holds —
 *
 *   - the demo vendor bundle (`demo-vendor.example.json`, TEST-ONLY),
 *   - the gate card payload that CLUBS hands out at
 *     `GET /api/gate-card/{ref}` (fixed inputs + challenge window),
 *   - the vendor's new bank account,
 *   - the bank-side evidence text,
 *
 * into the witness the circuit expects, and pins the 16 public signals (v1.1)
 * the gate will compare. The derivations below mirror
 * `circuits/src/account-change.circom` and are the same ones
 * `circuits/test/account-change.test.ts` uses, so the script and the
 * circuit tests cannot drift.
 *
 * Why a separate module: the CLI in `scripts/prove.ts` needs the same
 * checks as the tests, and the actual `groth16.fullProve` step needs the
 * built artifacts. Keeping the input build pure means it can be tested
 * without the circuit build.
 */
import { createHash } from "node:crypto";
import { poseidon1, poseidon2, poseidon3, poseidon4 } from "poseidon-lite";
import {
  EMPTY_OLD_ACCOUNT,
  EMPTY_OLD_ACCOUNT_HASH,
  accountHashOf,
  auditRefOf,
  credentialCommitmentOf,
  oldAccountAtRestOf,
  requestBindingOf,
  type CredentialSpec,
} from "./derivations.js";

export const CIRCUIT_ID = "account-change-v1.1";

/** Public-signal positions (README「Public signal order (16 signals, v1.1)」). */
export const SIGNAL = {
  contextHash: 0,
  attestationCommitment: 1,
  auditRef: 2,
  nullifier: 3,
  registryRoot: 4,
  credentialCommitment: 5,
  requiredRoleHash: 6,
  vendorId: 7,
  oldAccountAtRest: 8,
  isFirst: 9,
  audienceHash: 10,
  requestReceivedAt: 11,
  challengeId: 12,
  challengeIssuedAt: 13,
  challengeExpiresAt: 14,
  policyHash: 15,
} as const;

/** v1.1 (issue #1244): 4 outputs + 12 public inputs = 16 signals (was 18 in v1). */
export const SIGNALS_LENGTH = 16;

/** Context branch tags (v1 assignments). */
const CONTEXT_DOMAIN_A = 1102n;
const CONTEXT_DOMAIN_B = 1103n;

export interface DemoBundleCredential {
  repSecret: string;
  roleName: string;
  legalName: string;
  credentialStatus: number;
  validFrom: number;
  validUntil: number;
  registeredAt: number;
  credentialSalt: string;
  merklePath: string[];
  merkleIndices: string[];
}

export interface DemoBundleAccount {
  bankCode: string;
  branchCode: string;
  accountType: string;
  accountNumber: string;
  holderName: string;
}

export interface DemoVendorBundle {
  registryRoot: string;
  vendorId: string;
  requiredRoleHash: string;
  credential: DemoBundleCredential;
  oldAccount: DemoBundleAccount;
  oldAccountHash: string;
  circuitId: string;
}

/**
 * The gate-fixed part of a proof request, as handed to the prover.
 * CLUBS' `GET /api/gate-card/{ref}` returns it under `card.gate`;
 * a raw challenge record also carries `oldAccountHash` / `requestDigest`.
 */
export interface GateCardView {
  circuitId: string;
  registryRoot: string;
  vendorId: string;
  requiredRoleHash: string;
  audience: string;
  policy: string;
  requestCanonical: string;
  requestReceivedAt: number;
  challengeId: string;
  challengeIssuedAt: number;
  challengeExpiresAt: number;
  isFirst: 0 | 1;
  /**
   * v1.1 (issue #1244): the per-request nonce, issued and kept by the gate's
   * own request record. Handed to the prover to open the account bindings but
   * NEVER a public signal. Required.
   */
  bindingSalt: string;
  /** Gate-fixed old-account binding `Poseidon3(1104, oldAccountHash, r)`. */
  oldAccountAtRest: string;
  /** Present on the raw gate-card record (not in the public GET view). */
  oldAccountHash?: string;
  requestDigest?: string;
  /** Present on the raw gate-card record. */
  ref?: string;
}

export interface AccountFields {
  bankCode: string;
  branchCode: string;
  accountType: string;
  accountNumber: string;
  /** Defaults to the registered legal name (the holder binding requires it). */
  holderName?: string;
}

export interface BuildProverInputArgs {
  bundle: DemoVendorBundle;
  gate: GateCardView;
  account: AccountFields;
  /** fieldScalarOf(evidenceText) — provided by the caller or derived here. */
  bankEvidenceHash?: string;
  /** The text that appeared on the bank side (hashed here when no hash is given). */
  bankEvidenceText?: string;
}

export interface ProverBuildResult {
  input: Record<string, string | string[]>;
  /** 16 strings (v1.1), in the contract order — what snarkjs must return. */
  expectedPublicSignals: string[];
  derivation: {
    credentialCommitment: string;
    newAccountHash: string;
    /** The old-account hash folded into `auditRef` (EMPTY_OLD_ACCOUNT_HASH when `isFirst = 1`). */
    oldAccountHash: string;
    bankEvidenceHash: string;
    oldAccountAtRest: string;
    auditRef: string;
    roleHash: string;
    legalNameHash: string;
    audienceHash: string;
    requestDigest: string;
    policyHash: string;
    contextHash: string;
    attestationCommitment: string;
    nullifier: string;
  };
}

const fail = (message: string): never => {
  // imperative: sync pre-condition validation must abort the call site — no functional alternative
  // eslint-disable-next-line functional/no-throw-statements
  throw new Error(message);
};

/** Abort unless `condition` holds; the boolean result keeps call sites expression-shaped. */
const check = (condition: boolean, message: string): boolean => (condition ? true : fail(message));

const FIELD_R = BigInt(
  "21888242871839275222246405745257275088548364400416034343698204186575808495617",
);

/**
 * The SDK's `commitments.toScalar` for strings (SHA-256 of the UTF-8
 * bytes, mod r). Kept byte-identical with `@lemmaoracle/sdk` — the CLI
 * asserts the two agree before proving.
 */
const sha256Hex = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");

export const scalarOf = (text: string): bigint => BigInt(`0x${sha256Hex(text)}`) % FIELD_R;

/** The demo shared name normalizer (trim + ASCII uppercase). */
export const normalizeName = (name: string): string => name.trim().toUpperCase();

/**
 * The 照合番号 shown on the proof card — same derivation as
 * `ProofCardSubmit.vue` (`shortRef`): alphanumerics only, first 10, upper.
 */
export const displayedRefOf = (ref: string): string =>
  ref
    .replace(/[^A-Za-z0-9]/g, "")
    .slice(0, 10)
    .toUpperCase();

const decimalOf = (value: unknown, what: string): string => {
  const text =
    typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  return /^\d+$/.test(text) ? text : fail(`${what} must be a decimal string, got ${String(value)}`);
};

const intOf = (value: unknown, what: string): number => {
  const text = decimalOf(value, what);
  const n = Number(text);
  return Number.isSafeInteger(n) ? n : fail(`${what} is out of range: ${text}`);
};

const strOf = (value: unknown, what: string): string =>
  typeof value === "string" && value.trim() !== "" ? value : fail(`${what} is required (string)`);

/**
 * Normalize the several shapes a challenge arrives in:
 *   - `{ ok, card: { ..., gate } }`   (GET /api/gate-card/{ref})
 *   - `{ gate: { ... } }`
 *   - `{ circuitId, registryRoot, ... }` (gate object or raw record)
 */
export const gateViewOf = (raw: unknown): GateCardView => {
  const root = (raw ?? {}) as Record<string, unknown>;
  const card = root.card as Record<string, unknown> | undefined;
  const gate = (card?.gate ?? root.gate ?? root) as Record<string, unknown>;
  const picked = (key: string): unknown => gate[key] ?? card?.[key] ?? root[key];
  const isFirstRaw = picked("isFirst");
  const isFirst =
    isFirstRaw === true || isFirstRaw === 1 || isFirstRaw === "1"
      ? 1
      : isFirstRaw === false || isFirstRaw === 0 || isFirstRaw === "0"
        ? 0
        : fail("gate.isFirst must be 0 or 1");
  const oldAccountHash = picked("oldAccountHash");
  const requestDigest = picked("requestDigest");
  const ref = card?.ref ?? root.ref;
  return {
    circuitId: strOf(picked("circuitId"), "gate.circuitId"),
    registryRoot: decimalOf(picked("registryRoot"), "gate.registryRoot"),
    vendorId: decimalOf(picked("vendorId"), "gate.vendorId"),
    requiredRoleHash: decimalOf(picked("requiredRoleHash"), "gate.requiredRoleHash"),
    audience: strOf(picked("audience"), "gate.audience"),
    policy: strOf(picked("policy"), "gate.policy"),
    requestCanonical: strOf(picked("requestCanonical"), "gate.requestCanonical"),
    requestReceivedAt: intOf(picked("requestReceivedAt"), "gate.requestReceivedAt"),
    challengeId: decimalOf(picked("challengeId"), "gate.challengeId"),
    challengeIssuedAt: intOf(picked("challengeIssuedAt"), "gate.challengeIssuedAt"),
    challengeExpiresAt: intOf(picked("challengeExpiresAt"), "gate.challengeExpiresAt"),
    isFirst,
    bindingSalt: decimalOf(picked("bindingSalt"), "gate.bindingSalt"),
    oldAccountAtRest: decimalOf(picked("oldAccountAtRest"), "gate.oldAccountAtRest"),
    ...(oldAccountHash !== undefined
      ? { oldAccountHash: decimalOf(oldAccountHash, "gate.oldAccountHash") }
      : {}),
    ...(requestDigest !== undefined
      ? { requestDigest: decimalOf(requestDigest, "gate.requestDigest") }
      : {}),
    ...(typeof ref === "string" && ref.trim() !== "" ? { ref: ref.trim() } : {}),
  };
};

const parseBundle = (bundle: DemoVendorBundle): DemoVendorBundle => {
  const _bundleValid =
    check(
      bundle.circuitId === CIRCUIT_ID,
      `bundle.circuitId is ${bundle.circuitId}, expected ${CIRCUIT_ID}`,
    ) &&
    check(
      Array.isArray(bundle.credential.merklePath) && bundle.credential.merklePath.length === 20,
      "bundle.credential.merklePath must have 20 elements",
    ) &&
    check(
      Array.isArray(bundle.credential.merkleIndices) &&
        bundle.credential.merkleIndices.length === 20,
      "bundle.credential.merkleIndices must have 20 elements",
    );
  return bundle;
};

/**
 * Build the witness and the expected public signals.
 *
 * Every gate-fixed input is cross-checked against the bundle, so a
 * re-seeded registry (`seed:demo-vendor`) fails here with an actionable
 * message instead of a witness error deep inside snarkjs.
 */
export const buildProverInput = (args: BuildProverInputArgs): ProverBuildResult => {
  const bundle = parseBundle(args.bundle);
  const gate = args.gate;
  const _gateCircuitValid = check(
    gate.circuitId === CIRCUIT_ID,
    `gate.circuitId is ${gate.circuitId}, expected ${CIRCUIT_ID}`,
  );

  /* Gate-fixed values must be the ones this bundle was issued for. */
  const _gateValid =
    check(
      BigInt(gate.registryRoot) === BigInt(bundle.registryRoot),
      "registryRoot mismatch: the gate was re-seeded after this bundle was made.\n" +
        "Re-run `pnpm seed:demo-vendor`, update GATE_REGISTRY_ROOT (and the other " +
        "GATE_* values) on the CLUBS side, then request a new proof card.",
    ) &&
    check(
      BigInt(gate.vendorId) === BigInt(bundle.vendorId),
      "vendorId mismatch: the bundle and the gate card disagree",
    ) &&
    check(
      BigInt(gate.requiredRoleHash) === BigInt(bundle.requiredRoleHash),
      "requiredRoleHash mismatch: the bundle and the gate card disagree",
    ) &&
    check(
      gate.isFirst === 1 ||
        gate.oldAccountHash === undefined ||
        BigInt(gate.oldAccountHash) === BigInt(bundle.oldAccountHash),
      "oldAccountHash mismatch: the gate card was issued for a different " +
        "registered account than this bundle carries",
    );

  const cred = bundle.credential;
  const roleHash = poseidon1([scalarOf(`lemma:role:${cred.roleName}`)]);
  const legalNameHash = scalarOf(normalizeName(cred.legalName));
  const holderNameHash = scalarOf(normalizeName(bundle.oldAccount.holderName));
  const accountHolder = args.account.holderName ?? cred.legalName;
  const newHolderHash = scalarOf(normalizeName(accountHolder));
  const _credentialValid =
    check(
      roleHash === BigInt(gate.requiredRoleHash),
      `credential role "${cred.roleName}" does not match the gate's requiredRoleHash ` +
        '(keep DEMO_ROLE_NAME="account-change" for the demo bundle)',
    ) &&
    check(
      legalNameHash === holderNameHash,
      "holder binding impossible: the registered legal name and the old account " +
        "holder normalize to different hashes (demo normalizer: trim + ASCII uppercase)",
    ) &&
    check(
      newHolderHash === legalNameHash,
      `the new account must be held in the registered legal name ` +
        `("${cred.legalName}"); "${accountHolder}" hashes differently`,
    );

  const oldAccountHash = accountHashOf({
    bankCode: BigInt(bundle.oldAccount.bankCode),
    branchCode: BigInt(bundle.oldAccount.branchCode),
    accountType: BigInt(bundle.oldAccount.accountType),
    accountNumber: BigInt(bundle.oldAccount.accountNumber),
    holderNameHash,
  });
  /* v1.1: isFirst comes from the gate (it fixes oldAccountAtRest = 0 for a
     first registration). The bundle's old account is still checked against its
     hash; for an account change it is the registered account that the gate
     binds. */
  const _accountValid = check(
    oldAccountHash === BigInt(bundle.oldAccountHash),
    "bundle.oldAccountHash does not match the old account fields in the bundle " +
      "(the bundle was edited by hand?)",
  );

  /* Time window (the circuit rejects these; fail early with the reason). */
  const _windowValid =
    check(
      BigInt(cred.registeredAt) <= BigInt(gate.requestReceivedAt),
      "the credential was registered after the change request was received",
    ) &&
    check(
      BigInt(cred.validFrom) <= BigInt(gate.challengeIssuedAt),
      "the credential was not valid yet when the challenge was issued",
    ) &&
    check(
      BigInt(gate.challengeExpiresAt) <= BigInt(cred.validUntil),
      "the credential expires before the challenge window ends",
    ) &&
    check(
      gate.challengeIssuedAt < gate.challengeExpiresAt,
      "the challenge window is empty (issuedAt >= expiresAt)",
    ) &&
    check(
      gate.requestReceivedAt <= gate.challengeIssuedAt,
      "the challenge was issued before the request was received",
    );

  const credentialCommitment = credentialCommitmentOf({
    repSecret: BigInt(cred.repSecret),
    vendorId: BigInt(bundle.vendorId),
    roleHash,
    legalNameHash,
    credentialStatus: BigInt(cred.credentialStatus),
    validFrom: BigInt(cred.validFrom),
    validUntil: BigInt(cred.validUntil),
    registeredAt: BigInt(cred.registeredAt),
    credentialSalt: BigInt(cred.credentialSalt),
  } satisfies CredentialSpec);

  const newAccountHash = accountHashOf({
    bankCode: BigInt(args.account.bankCode),
    branchCode: BigInt(args.account.branchCode),
    accountType: BigInt(args.account.accountType),
    accountNumber: BigInt(args.account.accountNumber),
    holderNameHash: newHolderHash,
  });

  const bankEvidenceHash =
    args.bankEvidenceHash !== undefined
      ? BigInt(decimalOf(args.bankEvidenceHash, "bankEvidenceHash"))
      : args.bankEvidenceText !== undefined
        ? scalarOf(args.bankEvidenceText)
        : fail("bankEvidenceText or bankEvidenceHash is required");

  const audienceHash = scalarOf(gate.audience);
  const requestDigest = scalarOf(gate.requestCanonical);
  const policyHash = scalarOf(gate.policy);
  const _digestValid = check(
    gate.requestDigest === undefined || BigInt(gate.requestDigest) === requestDigest,
    "requestDigest mismatch: the gate card and this prover derive a different " +
      "digest from requestCanonical",
  );

  /* v1.1 (issue #1244): the gate issues a per-request nonce and keeps it in its own
     request record; it is handed to the prover here but NEVER becomes a public signal,
     never enters D1, and is never stored verifier-side. */
  const bindingSalt = BigInt(gate.bindingSalt);

  /* The old-account binding (gate-fixed public input): Poseidon3(1104, hash, r).
     First registration (isFirst = 1) binds nothing — the gate fixes 0 and the
     circuit ignores the old fields. */
  const oldAccountAtRest =
    gate.isFirst === 1 ? 0n : oldAccountAtRestOf(oldAccountHash, bindingSalt);
  const _oldAtRestValid = check(
    BigInt(gate.oldAccountAtRest) === oldAccountAtRest,
    "oldAccountAtRest mismatch: the gate fixed a different old-account binding " +
      "for this request (re-request the card, or check the registered account)",
  );

  /* What the circuit opens as the old account. An account change opens the
     registered account from its real fields. A first registration has none: the
     circuit leaves those fields unbound but still folds their hash into auditRef,
     so the agreed all-zero tuple is supplied (EMPTY_OLD_ACCOUNT) and the gate
     recomputes auditRef with EMPTY_OLD_ACCOUNT_HASH. */
  const first = gate.isFirst === 1;
  const openedOldAccount = first
    ? EMPTY_OLD_ACCOUNT
    : {
        bankCode: BigInt(bundle.oldAccount.bankCode),
        branchCode: BigInt(bundle.oldAccount.branchCode),
        accountType: BigInt(bundle.oldAccount.accountType),
        accountNumber: BigInt(bundle.oldAccount.accountNumber),
        holderNameHash,
      };
  const openedOldAccountHash = first ? EMPTY_OLD_ACCOUNT_HASH : oldAccountHash;

  const auditRef = auditRefOf(bindingSalt, newAccountHash, openedOldAccountHash, bankEvidenceHash);

  const ctxA = poseidon4([
    CONTEXT_DOMAIN_A,
    audienceHash,
    BigInt(gate.vendorId),
    requestBindingOf(requestDigest, bindingSalt),
  ]);
  const ctxB = poseidon4([
    CONTEXT_DOMAIN_B,
    BigInt(gate.challengeId),
    BigInt(gate.challengeIssuedAt),
    BigInt(gate.challengeExpiresAt),
  ]);
  const contextHash = poseidon4([ctxA, ctxB, BigInt(gate.registryRoot), policyHash]);
  const attestationCommitment = poseidon3([contextHash, credentialCommitment, auditRef]);
  const nullifier = poseidon2([credentialCommitment, BigInt(gate.challengeId)]);

  const input: Record<string, string | string[]> = {
    repSecret: cred.repSecret,
    roleHash: roleHash.toString(),
    legalNameHash: legalNameHash.toString(),
    credentialStatus: String(cred.credentialStatus),
    validFrom: String(cred.validFrom),
    validUntil: String(cred.validUntil),
    registeredAt: String(cred.registeredAt),
    credentialSalt: cred.credentialSalt,
    merklePath: [...cred.merklePath],
    merkleIndices: [...cred.merkleIndices],
    bindingSalt: bindingSalt.toString(),
    oldBankCode: openedOldAccount.bankCode.toString(),
    oldBranchCode: openedOldAccount.branchCode.toString(),
    oldAccountType: openedOldAccount.accountType.toString(),
    oldAccountNumber: openedOldAccount.accountNumber.toString(),
    oldHolderNameHash: openedOldAccount.holderNameHash.toString(),
    bankCode: BigInt(args.account.bankCode).toString(),
    branchCode: BigInt(args.account.branchCode).toString(),
    accountType: BigInt(args.account.accountType).toString(),
    accountNumber: BigInt(args.account.accountNumber).toString(),
    holderNameHash: newHolderHash.toString(),
    requestDigest: requestDigest.toString(),
    bankEvidenceHash: bankEvidenceHash.toString(),
    registryRoot: gate.registryRoot,
    credentialCommitment: credentialCommitment.toString(),
    requiredRoleHash: gate.requiredRoleHash,
    vendorId: gate.vendorId,
    oldAccountAtRest: oldAccountAtRest.toString(),
    isFirst: String(gate.isFirst),
    audienceHash: audienceHash.toString(),
    requestReceivedAt: String(gate.requestReceivedAt),
    challengeId: gate.challengeId,
    challengeIssuedAt: String(gate.challengeIssuedAt),
    challengeExpiresAt: String(gate.challengeExpiresAt),
    policyHash: policyHash.toString(),
  };

  /*
   * Signal values keyed by their contract position (`SIGNAL`). Building the
   * array from the keyed record keeps one source of truth: a new signal is a
   * compile error until its value is added here, and the wire order is always
   * the `SIGNAL` index order snarkjs must return.
   */
  const signalValues: Readonly<Record<number, string>> = {
    [SIGNAL.contextHash]: contextHash.toString(),
    [SIGNAL.attestationCommitment]: attestationCommitment.toString(),
    [SIGNAL.auditRef]: auditRef.toString(),
    [SIGNAL.nullifier]: nullifier.toString(),
    [SIGNAL.registryRoot]: gate.registryRoot,
    [SIGNAL.credentialCommitment]: credentialCommitment.toString(),
    [SIGNAL.requiredRoleHash]: gate.requiredRoleHash,
    [SIGNAL.vendorId]: gate.vendorId,
    [SIGNAL.oldAccountAtRest]: oldAccountAtRest.toString(),
    [SIGNAL.isFirst]: String(gate.isFirst),
    [SIGNAL.audienceHash]: audienceHash.toString(),
    [SIGNAL.requestReceivedAt]: String(gate.requestReceivedAt),
    [SIGNAL.challengeId]: gate.challengeId,
    [SIGNAL.challengeIssuedAt]: String(gate.challengeIssuedAt),
    [SIGNAL.challengeExpiresAt]: String(gate.challengeExpiresAt),
    [SIGNAL.policyHash]: policyHash.toString(),
  };
  const expectedPublicSignals: string[] = Array.from(
    { length: SIGNALS_LENGTH },
    (_unused: unknown, position: number) =>
      signalValues[position] ?? fail(`public signal ${String(position)} has no value`),
  );

  return {
    input,
    expectedPublicSignals,
    derivation: {
      credentialCommitment: credentialCommitment.toString(),
      newAccountHash: newAccountHash.toString(),
      oldAccountHash: openedOldAccountHash.toString(),
      bankEvidenceHash: bankEvidenceHash.toString(),
      oldAccountAtRest: oldAccountAtRest.toString(),
      auditRef: auditRef.toString(),
      roleHash: roleHash.toString(),
      legalNameHash: legalNameHash.toString(),
      audienceHash: audienceHash.toString(),
      requestDigest: requestDigest.toString(),
      policyHash: policyHash.toString(),
      contextHash: contextHash.toString(),
      attestationCommitment: attestationCommitment.toString(),
      nullifier: nullifier.toString(),
    },
  };
};
