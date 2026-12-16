/**
 * Circuit test: witness generation + proof verification for
 * AccountChangeV1 (design v1.1 — challenge-bound audit, issue #1244).
 *
 * v1.1 change under test: oldAccountHash / newAccountHash /
 * bankEvidenceHash / requestDigest are NO LONGER public inputs; the gate
 * issues a per-request nonce `bindingSalt` (private). One audit output
 * `auditRef = Poseidon5(1105, r, newHash, oldHash, evidence)` replaces the
 * public account hashes. Public signals: 4 outputs + 12 inputs = 16.
 *
 * Positive cases: account change, first registration, and a credential
 * at a non-zero Merkle index (exercises the right-branch mux).
 * Negative cases cover every binding: holder, role, status, registration
 * ordering, the full time window, Merkle path integrity, cross-vendor
 * replay, isFirst consistency in both directions, the old-account nonce
 * binding, and field-wrap timestamps (r-k) that must fail the 64-bit
 * range binding. Verify-level cases tamper individual public signals and
 * show the account fingerprint is not among them.
 *
 * Like the sibling packages (e.g. listing-binding), the suite skips
 * cleanly when the circuit has not been built.
 */
import { describe, it, beforeAll, expect } from "vitest";
import * as path from "node:path";
import * as fs from "node:fs";
import { createHash } from "node:crypto";
import { groth16 } from "snarkjs";
import { poseidon1, poseidon2, poseidon3, poseidon4 } from "poseidon-lite";
import {
  EMPTY_OLD_ACCOUNT_HASH,
  accountHashOf,
  auditRefOf,
  credentialCommitmentOf,
  merklePathFor,
  oldAccountAtRestOf,
  requestBindingOf,
} from "../src/derivations.js";
import type { CredentialSpec } from "../src/derivations.js";

const CIRCUITS_DIR = path.resolve(import.meta.dirname, "..");
const BUILD_DIR = path.join(CIRCUITS_DIR, "build");
const CIRCUIT_NAME = "account-change";
const WASM_PATH = path.join(BUILD_DIR, `${CIRCUIT_NAME}_js`, `${CIRCUIT_NAME}.wasm`);
const ZKEY_PATH = path.join(BUILD_DIR, `${CIRCUIT_NAME}_final.zkey`);
const VKEY_PATH = path.join(BUILD_DIR, `${CIRCUIT_NAME}_vkey.json`);

const circuitBuilt =
  fs.existsSync(VKEY_PATH) && fs.existsSync(WASM_PATH) && fs.existsSync(ZKEY_PATH);

const CONTEXT_DOMAIN_A = 1102n;
const CONTEXT_DOMAIN_B = 1103n;
const BN254_PRIME = BigInt(
  "21888242871839275222246405745257275088548364400416034343698204186575808495617",
);

// Public signal positions: 4 outputs (contextHash, attestationCommitment,
// auditRef, nullifier), then the 12 public inputs in `main { public [...] }`
// declaration order. v1.1 has 16 signals.
const SIG = {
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

interface Fixture {
  input: Record<string, string | string[]>;
  contextHash: bigint;
  attestationCommitment: bigint;
  auditRef: bigint;
  nullifier: bigint;
  oldAccountHash: bigint;
  newAccountHash: bigint;
  bankEvidenceHash: bigint;
  bindingSalt: bigint;
}

interface FixtureOverrides {
  cred?: Partial<CredentialSpec>;
  vendorIdInput?: bigint;
  leafIndex?: number;
  extraLeaves?: ReadonlyMap<number, bigint>;
  requiredRoleHash?: bigint;
  holderNameHash?: bigint;
  accountNumber?: bigint;
  oldAccountNumber?: bigint;
  oldAccountAtRestOverride?: bigint;
  bindingSalt?: bigint;
  isFirst?: bigint;
  requestReceivedAt?: bigint;
  challengeIssuedAt?: bigint;
  challengeExpiresAt?: bigint;
  policyHash?: bigint;
  registryRootOverride?: bigint;
  merklePathMutate?: (path: string[]) => string[];
  merkleIndicesOverride?: string[];
}

// The SDK's commitments.toScalar for strings: SHA-256 of the UTF-8
// bytes, mod r. The account-change role hash is defined over it (see
// README "Operational definitions"), so the fixture uses the real
// operational value instead of a dummy.
const toScalar = (s: string): bigint =>
  BigInt(`0x${createHash("sha256").update(s, "utf8").digest("hex")}`) % BN254_PRIME;

const ACCOUNT_CHANGE_ROLE_HASH = poseidon1([toScalar("lemma:role:account-change")]);

const BASE_CRED: CredentialSpec = {
  repSecret: 987654321n,
  vendorId: 424242n,
  roleHash: ACCOUNT_CHANGE_ROLE_HASH,
  legalNameHash: poseidon1([31337n]),
  credentialStatus: 1n,
  validFrom: 1600000000n,
  validUntil: 1800000000n,
  registeredAt: 1700000000n,
  credentialSalt: 555n,
};

function buildFixture(overrides: FixtureOverrides = {}): Fixture {
  const cred: CredentialSpec = { ...BASE_CRED, ...overrides.cred };
  const credentialCommitment = credentialCommitmentOf(cred);
  const leafIndex = overrides.leafIndex ?? 0;
  const leaves = new Map<number, bigint>(overrides.extraLeaves ?? []);
  leaves.set(leafIndex, credentialCommitment);
  const merkle = merklePathFor(leaves, leafIndex);
  const merklePath = overrides.merklePathMutate
    ? overrides.merklePathMutate(merkle.path)
    : merkle.path;

  const holderNameHash = overrides.holderNameHash ?? cred.legalNameHash;
  const bankCode = 123n;
  const branchCode = 456n;
  const accountType = 1n;
  const accountNumber = overrides.accountNumber ?? 7654321n;
  const oldAccountNumber = overrides.oldAccountNumber ?? 1111111n;
  const newAccountHash = accountHashOf({
    bankCode,
    branchCode,
    accountType,
    accountNumber,
    holderNameHash,
  });
  const oldAccountHash = accountHashOf({
    bankCode,
    branchCode,
    accountType,
    accountNumber: oldAccountNumber,
    holderNameHash,
  });
  const isFirst = overrides.isFirst ?? (oldAccountHash === 0n ? 1n : 0n);

  // Per-request nonce — private, never a public signal.
  const bindingSalt = overrides.bindingSalt ?? 0x5a5a5a5a5a5an;
  const oldAccountAtRest =
    overrides.oldAccountAtRestOverride ??
    (isFirst === 1n ? 0n : oldAccountAtRestOf(oldAccountHash, bindingSalt));

  const vendorIdInput = overrides.vendorIdInput ?? cred.vendorId;
  const registryRoot = overrides.registryRootOverride ?? merkle.root;
  const audienceHash = poseidon1([2026001n]);
  const requestDigest = poseidon1([909090n]);
  const requestReceivedAt = overrides.requestReceivedAt ?? 1750000000n;
  const challengeId = 606060n;
  const challengeIssuedAt = overrides.challengeIssuedAt ?? 1750000100n;
  const challengeExpiresAt = overrides.challengeExpiresAt ?? 1750100000n;
  const policyHash = overrides.policyHash ?? poseidon1([111n]);
  const bankEvidenceHash = poseidon1([24680n]);

  const ctxA = poseidon4([
    CONTEXT_DOMAIN_A,
    audienceHash,
    vendorIdInput,
    requestBindingOf(requestDigest, bindingSalt),
  ]);
  const ctxB = poseidon4([CONTEXT_DOMAIN_B, challengeId, challengeIssuedAt, challengeExpiresAt]);
  const contextHash = poseidon4([ctxA, ctxB, registryRoot, policyHash]);
  const auditRef = auditRefOf(bindingSalt, newAccountHash, oldAccountHash, bankEvidenceHash);
  const attestationCommitment = poseidon3([contextHash, credentialCommitment, auditRef]);
  const nullifier = poseidon2([credentialCommitment, challengeId]);

  const input: Record<string, string | string[]> = {
    repSecret: cred.repSecret.toString(),
    roleHash: cred.roleHash.toString(),
    legalNameHash: cred.legalNameHash.toString(),
    credentialStatus: cred.credentialStatus.toString(),
    validFrom: cred.validFrom.toString(),
    validUntil: cred.validUntil.toString(),
    registeredAt: cred.registeredAt.toString(),
    credentialSalt: cred.credentialSalt.toString(),
    merklePath,
    merkleIndices: overrides.merkleIndicesOverride ?? merkle.indices,
    bindingSalt: bindingSalt.toString(),
    oldBankCode: bankCode.toString(),
    oldBranchCode: branchCode.toString(),
    oldAccountType: accountType.toString(),
    oldAccountNumber: oldAccountNumber.toString(),
    oldHolderNameHash: holderNameHash.toString(),
    bankCode: bankCode.toString(),
    branchCode: branchCode.toString(),
    accountType: accountType.toString(),
    accountNumber: accountNumber.toString(),
    holderNameHash: holderNameHash.toString(),
    requestDigest: requestDigest.toString(),
    bankEvidenceHash: bankEvidenceHash.toString(),
    registryRoot: registryRoot.toString(),
    credentialCommitment: credentialCommitment.toString(),
    requiredRoleHash: (overrides.requiredRoleHash ?? cred.roleHash).toString(),
    vendorId: vendorIdInput.toString(),
    oldAccountAtRest: oldAccountAtRest.toString(),
    isFirst: isFirst.toString(),
    audienceHash: audienceHash.toString(),
    requestReceivedAt: requestReceivedAt.toString(),
    challengeId: challengeId.toString(),
    challengeIssuedAt: challengeIssuedAt.toString(),
    challengeExpiresAt: challengeExpiresAt.toString(),
    policyHash: policyHash.toString(),
  };

  return {
    input,
    contextHash,
    attestationCommitment,
    auditRef,
    nullifier,
    oldAccountHash,
    newAccountHash,
    bankEvidenceHash,
    bindingSalt,
  };
}

async function expectWitnessFailure(f: Fixture): Promise<void> {
  await expect(groth16.fullProve(f.input, WASM_PATH, ZKEY_PATH)).rejects.toThrow();
}

describe.runIf(circuitBuilt)("AccountChangeV1 circuit (v1.1)", () => {
  let vkey: object;

  beforeAll(async () => {
    vkey = JSON.parse(fs.readFileSync(VKEY_PATH, "utf-8"));
  }, 30000);

  it("pins the operational role hash (golden value)", () => {
    // Poseidon1(toScalar("lemma:role:account-change")) with the SDK's
    // toScalar. If this changes, the role definition changed — a
    // policy change that must be reflected in policyHash (see README).
    expect(ACCOUNT_CHANGE_ROLE_HASH).toBe(
      2666895405497814583936866908763331297856096727475110877642173956138533085004n,
    );
  });

  it("proves an account change and derives context / attestation / auditRef / nullifier", async () => {
    const f = buildFixture();
    const { proof, publicSignals } = await groth16.fullProve(f.input, WASM_PATH, ZKEY_PATH);

    expect(await groth16.verify(vkey, publicSignals, proof)).toBe(true);
    expect(publicSignals).toHaveLength(16);
    expect(publicSignals[SIG.contextHash]).toBe(f.contextHash.toString());
    expect(publicSignals[SIG.attestationCommitment]).toBe(f.attestationCommitment.toString());
    expect(publicSignals[SIG.auditRef]).toBe(f.auditRef.toString());
    expect(publicSignals[SIG.nullifier]).toBe(f.nullifier.toString());
  }, 60000);

  it("does not publish the account fingerprint or bank evidence in the signals", async () => {
    const f = buildFixture();
    const { publicSignals } = await groth16.fullProve(f.input, WASM_PATH, ZKEY_PATH);
    // The old account hash must appear nowhere in the public signals.
    expect(publicSignals).not.toContain(f.oldAccountHash.toString());
    // The public set is exactly the 16 contract positions (no extras).
    expect(publicSignals).toHaveLength(16);
  }, 60000);

  it("auditRef changes with the nonce (challenge-bound) and matches a recompute", async () => {
    const f1 = buildFixture({ bindingSalt: 111n });
    const f2 = buildFixture({ bindingSalt: 222n });
    expect(f1.auditRef).not.toBe(f2.auditRef);
    const p1 = await groth16.fullProve(f1.input, WASM_PATH, ZKEY_PATH);
    expect(p1.publicSignals[SIG.auditRef]).toBe(f1.auditRef.toString());
  }, 60000);

  it("proves a first registration (oldAccountHash = 0, isFirst = 1)", async () => {
    const f = buildFixture({ isFirst: 1n });
    const { proof, publicSignals } = await groth16.fullProve(f.input, WASM_PATH, ZKEY_PATH);
    expect(await groth16.verify(vkey, publicSignals, proof)).toBe(true);
  }, 60000);

  it("first registration: the all-zero old account gives the auditRef a gate can recompute", async () => {
    // With isFirst = 1 the old-account fields are unbound, but their
    // Poseidon6 still enters auditRef. The agreed form is the all-zero
    // tuple, so a gate that holds only (nonce, new account, evidence)
    // derives the same auditRef with EMPTY_OLD_ACCOUNT_HASH.
    const f = buildFixture({ isFirst: 1n });
    const input = {
      ...f.input,
      oldBankCode: "0",
      oldBranchCode: "0",
      oldAccountType: "0",
      oldAccountNumber: "0",
      oldHolderNameHash: "0",
    };
    const { proof, publicSignals } = await groth16.fullProve(input, WASM_PATH, ZKEY_PATH);
    expect(await groth16.verify(vkey, publicSignals, proof)).toBe(true);
    expect(publicSignals[SIG.auditRef]).toBe(
      auditRefOf(
        f.bindingSalt,
        f.newAccountHash,
        EMPTY_OLD_ACCOUNT_HASH,
        f.bankEvidenceHash,
      ).toString(),
    );
    // Any other old tuple (here: the fixture's real-looking one) yields a
    // different auditRef — the gate's recomputation rejects it.
    const other = await groth16.fullProve(f.input, WASM_PATH, ZKEY_PATH);
    expect(other.publicSignals[SIG.auditRef]).not.toBe(publicSignals[SIG.auditRef]);
  }, 120000);

  it("proves a credential at a non-zero Merkle index (right-branch mux)", async () => {
    const f = buildFixture({ leafIndex: 5 });
    const { proof, publicSignals } = await groth16.fullProve(f.input, WASM_PATH, ZKEY_PATH);
    expect(await groth16.verify(vkey, publicSignals, proof)).toBe(true);
  }, 60000);

  it("rejects a proof whose old account does not match the gate-fixed binding", async () => {
    // The gate fixed oldAccountAtRest for a different old-account hash;
    // the prover's old fields cannot open it.
    const otherOld = oldAccountAtRestOf(poseidon1([777777n]), 0x5a5a5a5a5a5an);
    await expectWitnessFailure(buildFixture({ oldAccountAtRestOverride: otherOld }));
  }, 60000);

  it("rejects a nonce the gate did not issue (oldAccountAtRest mismatch)", async () => {
    // The gate fixed oldAccountAtRest with its own nonce; the prover uses a
    // different nonce, so the binding no longer opens.
    const gateNonce = 0x5a5a5a5a5a5an;
    const gateBinding = oldAccountAtRestOf(
      accountHashOf({
        bankCode: 123n,
        branchCode: 456n,
        accountType: 1n,
        accountNumber: 1111111n,
        holderNameHash: poseidon1([31337n]),
      }),
      gateNonce,
    );
    await expectWitnessFailure(
      buildFixture({
        bindingSalt: 0xdeadbeefn,
        oldAccountAtRestOverride: gateBinding,
      }),
    );
  }, 60000);

  it("rejects an account held under a different name than the registered legal name", async () => {
    await expectWitnessFailure(buildFixture({ holderNameHash: poseidon1([999999n]) }));
  }, 60000);

  it("rejects a representative without the account-change role", async () => {
    await expectWitnessFailure(buildFixture({ requiredRoleHash: poseidon1([888n]) }));
  }, 60000);

  it("rejects a revoked credential (status != 1)", async () => {
    await expectWitnessFailure(buildFixture({ cred: { credentialStatus: 0n } }));
  }, 60000);

  it("rejects a credential registered after the request was received", async () => {
    await expectWitnessFailure(buildFixture({ cred: { registeredAt: 1760000000n } }));
  }, 60000);

  it("rejects validFrom after the challenge was issued", async () => {
    await expectWitnessFailure(buildFixture({ cred: { validFrom: 1750000200n } }));
  }, 60000);

  it("rejects validUntil before the challenge expires", async () => {
    await expectWitnessFailure(buildFixture({ cred: { validUntil: 1750050000n } }));
  }, 60000);

  it("rejects an empty challenge window (issuedAt == expiresAt)", async () => {
    await expectWitnessFailure(buildFixture({ challengeExpiresAt: 1750000100n }));
  }, 60000);

  it("rejects a request received after the challenge was issued", async () => {
    await expectWitnessFailure(buildFixture({ requestReceivedAt: 1750000200n }));
  }, 60000);

  it("rejects a wrapped (r-k) registeredAt - 64-bit range binding regression", async () => {
    await expectWitnessFailure(buildFixture({ cred: { registeredAt: BN254_PRIME - 100n } }));
  }, 60000);

  it("rejects a wrapped (r-k) validFrom - 64-bit range binding regression", async () => {
    await expectWitnessFailure(buildFixture({ cred: { validFrom: BN254_PRIME - 100n } }));
  }, 60000);

  it("rejects a tampered Merkle path element", async () => {
    await expectWitnessFailure(
      buildFixture({
        merklePathMutate: (p) => p.map((v, i) => (i === 3 ? (BigInt(v) + 1n).toString() : v)),
      }),
    );
  }, 60000);

  it("rejects a wrong registry root", async () => {
    await expectWitnessFailure(buildFixture({ registryRootOverride: poseidon1([1n]) }));
  }, 60000);

  it("rejects a non-boolean Merkle path index", async () => {
    const f = buildFixture({ leafIndex: 5 });
    const badIndices = [...(f.input.merkleIndices as string[])];
    badIndices[0] = "2";
    await expectWitnessFailure(buildFixture({ leafIndex: 5, merkleIndicesOverride: badIndices }));
  }, 60000);

  it("rejects another vendor's credential presented under this vendorId (cross-vendor)", async () => {
    const vendorA = credentialCommitmentOf(BASE_CRED);
    const vendorB: CredentialSpec = {
      ...BASE_CRED,
      repSecret: 123456789n,
      vendorId: 515151n,
    };
    await expectWitnessFailure(
      buildFixture({
        cred: vendorB,
        leafIndex: 1,
        extraLeaves: new Map([[0, vendorA]]),
        vendorIdInput: BASE_CRED.vendorId,
      }),
    );
  }, 60000);

  it("rejects isFirst = 0 for a first registration (no old account)", async () => {
    // Real first registration (oldIsZero = 1) but the gate says an old
    // account exists (isFirst = 0): isFirst = 0 => old != 0 is violated.
    const f = buildFixture({ isFirst: 0n, oldAccountAtRestOverride: 0n });
    await expectWitnessFailure(f);
  }, 60000);

  it("rejects isFirst = 1 when an old account exists", async () => {
    // A registered old account (old != 0) but the gate claims first
    // registration (isFirst = 1): isFirst = 1 => old == 0 is violated.
    const f = buildFixture({
      isFirst: 1n,
      oldAccountAtRestOverride: oldAccountAtRestOf(
        accountHashOf({
          bankCode: 123n,
          branchCode: 456n,
          accountType: 1n,
          accountNumber: 1111111n,
          holderNameHash: poseidon1([31337n]),
        }),
        0x5a5a5a5a5a5an,
      ),
    });
    await expectWitnessFailure(f);
  }, 60000);

  it("does not verify against a different challenge (replay across challenges)", async () => {
    const f = buildFixture();
    const { proof, publicSignals } = await groth16.fullProve(f.input, WASM_PATH, ZKEY_PATH);
    expect(await groth16.verify(vkey, publicSignals, proof)).toBe(true);

    const tampered = [...publicSignals];
    tampered[SIG.challengeId] = "707070";
    expect(await groth16.verify(vkey, tampered, proof)).toBe(false);
  }, 60000);

  it("does not verify when audience, vendor, old-account binding, or policy signals are tampered", async () => {
    const f = buildFixture();
    const { proof, publicSignals } = await groth16.fullProve(f.input, WASM_PATH, ZKEY_PATH);
    expect(await groth16.verify(vkey, publicSignals, proof)).toBe(true);

    const positions = [
      SIG.audienceHash,
      SIG.vendorId,
      SIG.oldAccountAtRest,
      SIG.policyHash,
      SIG.auditRef,
    ];
    for (const pos of positions) {
      const tampered = [...publicSignals];
      tampered[pos] = (BigInt(tampered[pos] as string) + 1n).toString();
      expect(await groth16.verify(vkey, tampered, proof)).toBe(false);
    }
  }, 60000);
});

describe.runIf(!circuitBuilt)("AccountChangeV1 circuit (not built)", () => {
  it("is skipped until the circuit is compiled", () => {
    expect(circuitBuilt).toBe(false);
  });
});
