/**
 * TS mirror of the AccountChangeV1 circuit's derivations
 * (circuits/src/account-change.circom, design v1.1).
 *
 * SINGLE SOURCE for the Merkle tree and the leaf pre-image hashes:
 * `circuits/test/account-change.test.ts` (fixtures) and
 * `scripts/seed-demo-vendor.ts` (demo vendor bundle) both import from
 * here, so the two sides cannot diverge. Any change here must be mirrored
 * in the circom and is a breaking change for registered proofs.
 *
 * Merkle tree: hand-rolled depth-20 Poseidon2 tree whose empty leaf is 0
 * (zero-subtree hashing). This is the registry root layout the gate
 * publishes; the circuit constrains inclusion with the boolean-constrained
 * quadratic-mux checker.
 */
import { poseidon1, poseidon2, poseidon3, poseidon4, poseidon5, poseidon6 } from "poseidon-lite";

/** Merkle depth — must match `= AccountChangeV1(20)` in the circom. */
export const TREE_LEVELS = 20;

/** Domain tag for the bank-account tuple (`Poseidon6` pre-image head). */
export const ACCOUNT_DOMAIN = 1101n;

/**
 * Domain tag for the old-account-at-rest binding (v1.1, issue #1244):
 * `oldAccountAtRest = Poseidon3(1104, oldAccountHash, bindingSalt)`.
 * The gate fixes this as a public input for every request (the nonce is
 * per request, so the value is never stored in the registry tree).
 */
export const OLD_AT_REST_DOMAIN = 1104n;

/**
 * Domain tag for the challenge-bound audit reference (v1.1, issue #1244):
 * `auditRef = Poseidon5(1105, bindingSalt, newAccountHash, oldAccountHash,
 * bankEvidenceHash)`. It is the one public output that replaces the
 * previously-public account hashes; only the gate (holding plaintext + the
 * per-request nonce) can recompute it.
 */
export const AUDIT_DOMAIN = 1105n;

// Zero-subtree hashes for a Poseidon2 Merkle tree whose empty leaf is 0.
// Built by folding the empty leaf upward: level 0 is 0n, each next level is
// Poseidon2(prev, prev). Immutable accumulation keeps the table a `const`.
const zeroSubtree: readonly bigint[] = Array.from(
  { length: TREE_LEVELS },
  (_unused: unknown) => 0n,
).reduce<readonly bigint[]>(
  (acc: readonly bigint[]) => {
    const prev = acc[acc.length - 1] as bigint;
    return [...acc, poseidon2([prev, prev])];
  },
  [0n],
);

/** Root of the subtree at (level, idx) for a sparse leaf assignment. */
export function subtreeRoot(
  leaves: ReadonlyMap<number, bigint>,
  level: number,
  idx: number,
): bigint {
  const lo = idx * 2 ** level;
  const hi = lo + 2 ** level;
  const occupied = Array.from(leaves.keys()).some((k: number) => k >= lo && k < hi);
  return !occupied
    ? (zeroSubtree[level] as bigint)
    : level === 0
      ? (leaves.get(idx) as bigint)
      : poseidon2([
          subtreeRoot(leaves, level - 1, idx * 2),
          subtreeRoot(leaves, level - 1, idx * 2 + 1),
        ]);
}

/**
 * Inclusion path for the leaf at `index`: siblings (as decimal strings)
 * and index bits, level 0 first. Same tuple the circuit takes as
 * `merklePath` / `merkleIndices`.
 */
export function merklePathFor(
  leaves: ReadonlyMap<number, bigint>,
  index: number,
): { root: bigint; path: string[]; indices: string[] } {
  const levels = Array.from({ length: TREE_LEVELS }, (_unused: unknown, level: number) => level);
  return {
    root: subtreeRoot(leaves, TREE_LEVELS, 0),
    path: levels.map((level: number) =>
      subtreeRoot(leaves, level, (index >> level) ^ 1).toString(),
    ),
    indices: levels.map((level: number) => String((index >> level) & 1)),
  };
}

/** Credential leaf pre-image (agent-identity sub-hash layout). */
export interface CredentialSpec {
  repSecret: bigint;
  vendorId: bigint;
  roleHash: bigint;
  legalNameHash: bigint;
  credentialStatus: bigint;
  validFrom: bigint;
  validUntil: bigint;
  registeredAt: bigint;
  credentialSalt: bigint;
}

/**
 * `credentialCommitment` — the registry leaf. Layout (README「Bindings」):
 *   identityHash  = Poseidon2(vendorId, Poseidon1(repSecret))
 *   authorityHash = Poseidon2(roleHash, legalNameHash)
 *   lifecycleHash = Poseidon4(status, validFrom, validUntil, registeredAt)
 *   credentialCommitment = Poseidon4(identityHash, authorityHash,
 *                                    lifecycleHash, credentialSalt)
 */
export function credentialCommitmentOf(c: CredentialSpec): bigint {
  const identityHash = poseidon2([c.vendorId, poseidon1([c.repSecret])]);
  const authorityHash = poseidon2([c.roleHash, c.legalNameHash]);
  const lifecycleHash = poseidon4([c.credentialStatus, c.validFrom, c.validUntil, c.registeredAt]);
  return poseidon4([identityHash, authorityHash, lifecycleHash, c.credentialSalt]);
}

/** Account tuple components as field elements (fixed-width decimal parse). */
export interface AccountTuple {
  bankCode: bigint;
  branchCode: bigint;
  accountType: bigint;
  accountNumber: bigint;
  holderNameHash: bigint;
}

/** `newAccountHash = Poseidon6(1101, bank, branch, type, number, holder)`. */
export function accountHashOf(a: AccountTuple): bigint {
  return poseidon6([
    ACCOUNT_DOMAIN,
    a.bankCode,
    a.branchCode,
    a.accountType,
    a.accountNumber,
    a.holderNameHash,
  ]);
}

/**
 * The old-account tuple of a first registration (v1.1): every field is 0.
 *
 * With `isFirst = 1` the circuit does not bind the old-account fields to
 * anything, but it still folds `Poseidon6(1101, old fields)` into
 * `auditRef`. The gate has to recompute `auditRef` from its own records, so
 * the value needs one agreed form: the prover supplies this all-zero tuple
 * and both sides use {@link EMPTY_OLD_ACCOUNT_HASH} as the old-account hash.
 * A prover that supplies anything else produces an `auditRef` the gate
 * rejects (fail-closed).
 */
export const EMPTY_OLD_ACCOUNT: AccountTuple = {
  bankCode: 0n,
  branchCode: 0n,
  accountType: 0n,
  accountNumber: 0n,
  holderNameHash: 0n,
};

/** `Poseidon6(1101, 0, 0, 0, 0, 0)` — the old-account hash inside `auditRef` when `isFirst = 1`. */
export const EMPTY_OLD_ACCOUNT_HASH: bigint = accountHashOf(EMPTY_OLD_ACCOUNT);

/**
 * `oldAccountAtRest` — the gate-fixed binding of the old account (v1.1).
 * Hash of the old account tuple, salted with the per-request nonce so the
 * raw fingerprint never appears as a public input. Only an account change
 * (`isFirst = 0`) uses it; for a first registration the gate fixes the
 * public input to 0 and this function is not called (the circuit requires
 * `isFirst = 1` ⇔ `oldAccountAtRest = 0`).
 */
export function oldAccountAtRestOf(oldAccountHash: bigint, bindingSalt: bigint): bigint {
  return poseidon3([OLD_AT_REST_DOMAIN, oldAccountHash, bindingSalt]);
}

/**
 * `auditRef` — the challenge-bound audit value (v1.1). Published as an
 * output; recomputable only from plaintext + the nonce.
 */
export function auditRefOf(
  bindingSalt: bigint,
  newAccountHash: bigint,
  oldAccountHash: bigint,
  bankEvidenceHash: bigint,
): bigint {
  return poseidon5([AUDIT_DOMAIN, bindingSalt, newAccountHash, oldAccountHash, bankEvidenceHash]);
}

/**
 * The private request binding folded into the context (v1.1):
 * `requestBinding = Poseidon2(requestDigest, bindingSalt)`. Replaces the
 * previously-public `requestDigest` input.
 */
export function requestBindingOf(requestDigest: bigint, bindingSalt: bigint): bigint {
  return poseidon2([requestDigest, bindingSalt]);
}
