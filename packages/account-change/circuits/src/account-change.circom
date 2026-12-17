pragma circom 2.1.0;

include "circomlib/circuits/poseidon.circom";
include "circomlib/circuits/comparators.circom";
include "circomlib/circuits/bitify.circom";

/**
 * AccountChangeV1 — proof for a bank-account change request
 * (ProofGate / GENIAC design v1.1, review #1244: challenge-bound audit).
 *
 * Circuit ID: account-change-v1.1
 *   (`account-change-v1` stays registered with the v1.0 artifacts — 18
 *   public signals, account fingerprints public. Circuits are immutable in
 *   the Lemma registry, so v1.1 is a separate registration.)
 *
 * Statement proven (one sentence):
 *   A representative who (a) is registered in the verifier's vendor
 *   registry *before* the change request was received, and (b) holds the
 *   account-change role, approves *this* old -> new account change,
 *   for *this* verifier (audience) and *this* gate-issued challenge.
 *   The new account is held in the vendor's own registered legal name and
 *   is bound to bank-side account-control evidence.
 *
 * v1.1 goal (issue #1244): the bank-account fingerprint must not be a
 * public input — a bank/branch-fixed search over the public values must
 * not recover the account number. So:
 *   - oldAccountHash / newAccountHash / bankEvidenceHash are NO LONGER
 *     public inputs. They are witness (private) values.
 *   - The gate issues a per-request nonce `bindingSalt` (r). It is a
 *     private input; it is NOT a public input, not in D1, not in the
 *     verifier-side record (only the gate's request record keeps it).
 *   - The old account is bound *in-circuit*: the committed oldAccountHash
 *     opens from the real old-account fields and the nonce
 *     (oldAccountAtRest = Poseidon3(1104, oldAccountHash, bindingSalt)),
 *     and the gate fixes oldAccountAtRest as a public input, so the
 *     proof cannot be re-pointed at a different old account. The
 *     credential leaf layout is unchanged from v1.0; the prover must hold
 *     the old account's plaintext fields (see the package README).
 *   - One audit value is published as an output:
 *       auditRef = Poseidon(1105, bindingSalt, newAccountHash,
 *                           oldAccountHash, bankEvidenceHash)
 *     Only a holder of the plaintext account + the nonce (the gate's
 *     request record) can recompute it and check it against the output.
 *   - requestDigest is no longer a public input; it is folded into the
 *     context derivation as a private binding
 *     (Poseidon2(requestDigest, bindingSalt)), so the context is not a
 *     narrow "template + account number" space and the public context
 *     does not leak the digest.
 *
 * Five bindings (design v1.1):
 *   1. Subject  — credential leaf inclusion in registryRoot (Merkle) +
 *                 knowledge of the representative secret key.
 *   2. Content  — newAccountHash opens in-circuit from the real account
 *                 fields, and the old account is tied to the gate-fixed
 *                 oldAccountAtRest; neither hash is public.
 *   3. Holder   — the new account's holder-name hash must equal the legal
 *                 name hash inside the registered credential.
 *   4. Context  — contextHash is *derived in-circuit* from its public
 *                 components (audience, vendor, challenge window, registry
 *                 root, policy hash) plus the private (requestDigest,
 *                 nonce) binding; it is never prover-supplied.
 *                 nullifier = Poseidon2(credentialCommitment, challengeId).
 *   5. Execution — off-circuit gate policy (see package README).
 *
 * GateInput (gate-fixed public inputs, high-entropy values only):
 *   registryRoot, requiredRoleHash, vendorId, oldAccountAtRest, isFirst,
 *   audienceHash, requestReceivedAt, challengeIssuedAt,
 *   challengeExpiresAt, policyHash
 *
 * Prover-selected public input:
 *   credentialCommitment — chosen by the prover, but bound by the
 *   Merkle inclusion check against the gate-fixed registryRoot.
 *
 * Gate-derived public input:
 *   isFirst — the gate derives it from its own records, and the circuit
 *   forces consistency with the old-account material (see §6).
 *
 * Private inputs (never public):
 *   bindingSalt (per-request nonce r), requestDigest,
 *   oldAccount fields (bankCodeOld, branchCodeOld, accountTypeOld,
 *   accountNumberOld, holderNameHashOld), bankEvidenceHash,
 *   newAccount fields, credential witness.
 *
 * Public outputs:
 *   contextHash            Poseidon4 over the context components
 *                          (requestBinding = Poseidon2(requestDigest, r))
 *   attestationCommitment  Poseidon3(contextHash, credentialCommitment, auditRef)
 *   auditRef               Poseidon5(1105, r, newAccountHash, oldAccountHash,
 *                                    bankEvidenceHash)
 *   nullifier              Poseidon2(credentialCommitment, challengeId)
 *
 * Credential leaf (leaf == credentialCommitment):
 *   identityHash  = Poseidon2(vendorId, repPubKey)
 *   authorityHash = Poseidon2(roleHash, legalNameHash)
 *   lifecycleHash = Poseidon4(status, validFrom, validUntil, registeredAt)
 *   credentialCommitment = Poseidon4(identityHash, authorityHash,
 *                                    lifecycleHash, credentialSalt)
 *   repPubKey = Poseidon1(repSecret), status: 1 = active.
 *
 * Account hash (canonical encoding; numeric fields are parsed as
 * fixed-width decimals off-circuit so leading zeros are preserved):
 *   accountHash = Poseidon6(1101, bankCode, branchCode, accountType,
 *                           accountNumber, holderNameHash)
 *
 * The Merkle checker is the boolean-constrained quadratic-mux version
 * from listing-binding.circom (the ternary-expression variants in
 * data-commitment / agent-identity-valid do not constrain path indices
 * to be boolean and are deliberately not reused).
 */

// ── MerkleProofChecker (Poseidon2 nodes; quadratic Mux) ─────────────
// Copied from packages/roles/circuits/src/listing-binding.circom.

template MerkleProofChecker(nLevels) {
    signal input leaf;
    signal input root;
    signal input pathElements[nLevels];
    signal input pathIndices[nLevels];

    component hashers[nLevels];
    signal levelHashes[nLevels + 1];
    // Intermediate for quadratic mux: s * (sibling - current)
    signal muxDiff[nLevels];

    levelHashes[0] <== leaf;

    var i;
    for (i = 0; i < nLevels; i++) {
        // pathIndices must be boolean
        pathIndices[i] * (pathIndices[i] - 1) === 0;

        // s=0 → left=current, right=sibling
        // s=1 → left=sibling, right=current
        muxDiff[i] <== pathIndices[i] * (pathElements[i] - levelHashes[i]);

        hashers[i] = Poseidon(2);
        hashers[i].inputs[0] <== levelHashes[i] + muxDiff[i];
        hashers[i].inputs[1] <== pathElements[i] - muxDiff[i];

        levelHashes[i + 1] <== hashers[i].out;
    }

    levelHashes[nLevels] === root;
}

// ── AccountChangeV1 ─────────────────────────────────────────────

// Domain tags.
//   1101 = bank account tuple, 1102/1103 = context derivation branches,
//   1104 = old-account-at-rest binding (gate-fixed tree/public binding),
//   1105 = audit reference (challenge-bound account fingerprint).
template AccountChangeV1(nLevels) {
    // ── Private inputs: credential ──────────────────────────────────
    signal input repSecret;        // representative's secret key
    signal input roleHash;         // role inside the credential
    signal input legalNameHash;    // vendor legal name hash (normalized)
    signal input credentialStatus; // 1 = active
    signal input validFrom;        // credential validity start (unix sec)
    signal input validUntil;       // credential validity end (unix sec)
    signal input registeredAt;     // when the credential was registered
    signal input credentialSalt;   // blinding for credentialCommitment
    signal input merklePath[nLevels];
    signal input merkleIndices[nLevels];

    // ── Private inputs: per-request nonce (from the gate's request record) ──
    signal input bindingSalt;      // r — never public

    // ── Private inputs: old account fields ──────────────────────────
    signal input oldBankCode;
    signal input oldBranchCode;
    signal input oldAccountType;
    signal input oldAccountNumber;
    signal input oldHolderNameHash;

    // ── Private inputs: new account fields ──────────────────────────
    signal input bankCode;
    signal input branchCode;
    signal input accountType;      // e.g. 1 = ordinary (futsu), 2 = current (toza)
    signal input accountNumber;
    signal input holderNameHash;   // normalized holder name hash

    // ── Private inputs: request + bank evidence ─────────────────────
    signal input requestDigest;    // digest of the change request as received
    signal input bankEvidenceHash; // hash of bank-side evidence (private)

    // ── Public inputs (GateInput: fixed by the gate; high-entropy only) ──
    signal input registryRoot;
    signal input credentialCommitment;
    signal input requiredRoleHash;
    signal input vendorId;
    signal input oldAccountAtRest; // Poseidon3(1104, oldAccountHash, bindingSalt)
    signal input isFirst;          // consistency with old-account material (§6)
    signal input audienceHash;     // verifier (recipient of the change)
    signal input requestReceivedAt;
    signal input challengeId;
    signal input challengeIssuedAt;
    signal input challengeExpiresAt;
    signal input policyHash;       // hash of the statement/policy version

    // ── Public outputs ──────────────────────────────────────────────
    signal output contextHash;
    signal output attestationCommitment;
    signal output auditRef;
    signal output nullifier;

    // ── 1. Subject: key possession + credential commitment ──────────
    component pkDeriver = Poseidon(1);
    pkDeriver.inputs[0] <== repSecret;
    // repPubKey is an intermediate; it enters identityHash below.

    component identityHasher = Poseidon(2);
    identityHasher.inputs[0] <== vendorId;
    identityHasher.inputs[1] <== pkDeriver.out;

    component authorityHasher = Poseidon(2);
    authorityHasher.inputs[0] <== roleHash;
    authorityHasher.inputs[1] <== legalNameHash;

    component lifecycleHasher = Poseidon(4);
    lifecycleHasher.inputs[0] <== credentialStatus;
    lifecycleHasher.inputs[1] <== validFrom;
    lifecycleHasher.inputs[2] <== validUntil;
    lifecycleHasher.inputs[3] <== registeredAt;

    component commitmentHasher = Poseidon(4);
    commitmentHasher.inputs[0] <== identityHasher.out;
    commitmentHasher.inputs[1] <== authorityHasher.out;
    commitmentHasher.inputs[2] <== lifecycleHasher.out;
    commitmentHasher.inputs[3] <== credentialSalt;
    commitmentHasher.out === credentialCommitment;

    // ── 2. Subject: registry inclusion (leaf == credentialCommitment) ─
    component merkle = MerkleProofChecker(nLevels);
    merkle.leaf <== credentialCommitment;
    merkle.root <== registryRoot;
    var i;
    for (i = 0; i < nLevels; i++) {
        merkle.pathElements[i] <== merklePath[i];
        merkle.pathIndices[i] <== merkleIndices[i];
    }

    // ── 3. Authority: role + active status ──────────────────────────
    roleHash === requiredRoleHash;
    credentialStatus === 1;

    // ── 4. Holder binding: account holder == registered legal name ──
    holderNameHash === legalNameHash;

    // ── 5. Content binding: open both account hashes from fields ────
    // New account: the gate fixes the expected new account through the
    // audit value (§9) and its own request record — never as a public
    // input here.
    component newAccountHasher = Poseidon(6);
    newAccountHasher.inputs[0] <== 1101; // ACCOUNT_DOMAIN
    newAccountHasher.inputs[1] <== bankCode;
    newAccountHasher.inputs[2] <== branchCode;
    newAccountHasher.inputs[3] <== accountType;
    newAccountHasher.inputs[4] <== accountNumber;
    newAccountHasher.inputs[5] <== holderNameHash;

    // Old account: the fields hash to oldAccountHash, which is then bound
    // to the nonce and compared to the gate-fixed oldAccountAtRest. The
    // old account hash never leaves the circuit.
    component oldAccountHasher = Poseidon(6);
    oldAccountHasher.inputs[0] <== 1101; // ACCOUNT_DOMAIN
    oldAccountHasher.inputs[1] <== oldBankCode;
    oldAccountHasher.inputs[2] <== oldBranchCode;
    oldAccountHasher.inputs[3] <== oldAccountType;
    oldAccountHasher.inputs[4] <== oldAccountNumber;
    oldAccountHasher.inputs[5] <== oldHolderNameHash;

    // Old-account binding opened only for an account change (isFirst = 0).
    // First registration (isFirst = 1) has no old account; the gate fixes
    // oldAccountAtRest = 0 and the binding fields are ignored, so the
    // selector (1 - isFirst) gates the equality.
    component oldAtRestHasher = Poseidon(3);
    oldAtRestHasher.inputs[0] <== 1104; // OLD_AT_REST_DOMAIN
    oldAtRestHasher.inputs[1] <== oldAccountHasher.out;
    oldAtRestHasher.inputs[2] <== bindingSalt;
    (1 - isFirst) * (oldAtRestHasher.out - oldAccountAtRest) === 0;

    // ── 6. First-registration consistency ───────────────────────────
    // isFirst is not a free flag. oldAccountHash is no longer a public
    // input, so we bind isFirst to the gate-fixed old-account value:
    //   isFirst = 1  ⇒  oldAccountAtRest = 0   (no old account; the gate
    //                   fixes 0, and §5 ignores the old fields)
    //   isFirst = 0  ⇒  oldAccountAtRest ≠ 0   (a registered old account,
    //                   opened in §5 from the real old fields + the nonce)
    isFirst * (isFirst - 1) === 0;
    component oldAtRestIsZero = IsZero();
    oldAtRestIsZero.in <== oldAccountAtRest;
    // isFirst = 1 ⇒ binding zero:  isFirst * (1 - isZero) = 0
    isFirst * (1 - oldAtRestIsZero.out) === 0;
    // isFirst = 0 ⇒ binding non-zero:  (1 - isFirst) * isZero = 0
    (1 - isFirst) * oldAtRestIsZero.out === 0;

    // ── 7. Time bindings (all 64-bit ranged) ────────────────────────
    component validFromBits = Num2Bits(64);
    validFromBits.in <== validFrom;
    component validUntilBits = Num2Bits(64);
    validUntilBits.in <== validUntil;
    component registeredAtBits = Num2Bits(64);
    registeredAtBits.in <== registeredAt;
    component requestReceivedAtBits = Num2Bits(64);
    requestReceivedAtBits.in <== requestReceivedAt;
    component challengeIssuedAtBits = Num2Bits(64);
    challengeIssuedAtBits.in <== challengeIssuedAt;
    component challengeExpiresAtBits = Num2Bits(64);
    challengeExpiresAtBits.in <== challengeExpiresAt;

    // Credential must cover the whole challenge window:
    //   validFrom <= challengeIssuedAt < challengeExpiresAt <= validUntil
    component validFromCheck = LessEqThan(64);
    validFromCheck.in[0] <== validFrom;
    validFromCheck.in[1] <== challengeIssuedAt;
    validFromCheck.out === 1;

    component windowCheck = LessThan(64);
    windowCheck.in[0] <== challengeIssuedAt;
    windowCheck.in[1] <== challengeExpiresAt;
    windowCheck.out === 1;

    component validUntilCheck = LessEqThan(64);
    validUntilCheck.in[0] <== challengeExpiresAt;
    validUntilCheck.in[1] <== validUntil;
    validUntilCheck.out === 1;

    // Registration must predate the request, and the request must
    // predate the challenge.
    component registeredCheck = LessEqThan(64);
    registeredCheck.in[0] <== registeredAt;
    registeredCheck.in[1] <== requestReceivedAt;
    registeredCheck.out === 1;

    component receivedCheck = LessEqThan(64);
    receivedCheck.in[0] <== requestReceivedAt;
    receivedCheck.in[1] <== challengeIssuedAt;
    receivedCheck.out === 1;

    // ── 8. Context derivation (in-circuit; never prover-supplied) ───
    // The request digest is bound with the nonce so the context is not a
    // narrow space and does not publicly reveal the digest.
    component requestBinding = Poseidon(2);
    requestBinding.inputs[0] <== requestDigest;
    requestBinding.inputs[1] <== bindingSalt;

    component ctxA = Poseidon(4);
    ctxA.inputs[0] <== 1102; // CONTEXT_DOMAIN_A
    ctxA.inputs[1] <== audienceHash;
    ctxA.inputs[2] <== vendorId;
    ctxA.inputs[3] <== requestBinding.out;

    component ctxB = Poseidon(4);
    ctxB.inputs[0] <== 1103; // CONTEXT_DOMAIN_B
    ctxB.inputs[1] <== challengeId;
    ctxB.inputs[2] <== challengeIssuedAt;
    ctxB.inputs[3] <== challengeExpiresAt;

    component ctxHasher = Poseidon(4);
    ctxHasher.inputs[0] <== ctxA.out;
    ctxHasher.inputs[1] <== ctxB.out;
    ctxHasher.inputs[2] <== registryRoot;
    ctxHasher.inputs[3] <== policyHash;
    contextHash <== ctxHasher.out;

    // ── 9. Audit value, attestation, nullifier ──────────────────────
    // One challenge-bound audit value replaces the public account hashes
    // and bank-evidence hash. Only the gate (holding plaintext + r) can
    // recompute it.
    component auditHasher = Poseidon(5);
    auditHasher.inputs[0] <== 1105; // AUDIT_DOMAIN
    auditHasher.inputs[1] <== bindingSalt;
    auditHasher.inputs[2] <== newAccountHasher.out;
    auditHasher.inputs[3] <== oldAccountHasher.out;
    auditHasher.inputs[4] <== bankEvidenceHash;
    auditRef <== auditHasher.out;

    component attHasher = Poseidon(3);
    attHasher.inputs[0] <== contextHash;
    attHasher.inputs[1] <== credentialCommitment;
    attHasher.inputs[2] <== auditRef;
    attestationCommitment <== attHasher.out;

    component nullHasher = Poseidon(2);
    nullHasher.inputs[0] <== credentialCommitment;
    nullHasher.inputs[1] <== challengeId;
    nullifier <== nullHasher.out;
}

// Default: 20 levels = 2^20 ≈ 1M max registered credentials.
component main {
    public [
        registryRoot, credentialCommitment, requiredRoleHash, vendorId,
        oldAccountAtRest, isFirst, audienceHash, requestReceivedAt,
        challengeId, challengeIssuedAt, challengeExpiresAt, policyHash
    ]
} = AccountChangeV1(20);
