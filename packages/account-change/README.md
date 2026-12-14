# account-change

ZK circuit for Lemma **ProofGate**: a cryptographic proof for a
bank-account change request (GENIAC design **v1.1**).

Circuit ID: `account-change-v1.1` · Circom + Groth16 / BN254

> **Two registrations.** Circuits are insert-only in the Lemma registry, so
> each interface has its own id. `account-change-v1.1` is this README (16
> public signals, account fingerprints private, issue #1244).
> `account-change-v1` is the earlier v1.0 interface (18 public signals,
> account fingerprints public) and stays registered with its own artifacts;
> new integrations must not use it.

## Statement

> A representative who (a) is registered in the verifier's vendor
> registry _before_ the change request was received, and (b) holds the
> account-change role, approves _this_ old → new account change,
> for _this_ verifier (audience) and _this_ gate-issued challenge.
> The new account is held in the vendor's own registered legal name and
> is bound to bank-side account-control evidence.

## Bindings

| #   | Binding        | Mechanism                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| --- | -------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Subject        | Credential leaf inclusion in `registryRoot` (depth-20 Poseidon Merkle, boolean-constrained checker from `listing-binding`) + knowledge of the representative secret (`Poseidon1(secret)` inside the leaf)                                                                                                                                                                                                                                                                                                                                                                               |
| 2   | Content (v1.1) | The account fingerprints are **not** public. The prover opens `newAccountHash` and `oldAccountHash` in-circuit from the real account fields; the old account is bound to the gate by `oldAccountAtRest = Poseidon3(1104, oldAccountHash, bindingSalt)` (gate-fixed public input, registry leaf carries the same material), and the new account is bound through the challenge-bound audit value (see #3/#5). A bank/branch-fixed search over the public signals cannot recover an account number                                                                                        |
| 3   | Holder         | `holderNameHash === legalNameHash` (the legal name inside the registered credential). A leaked representative key cannot divert funds to a third-party-named account                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 4   | Context        | `contextHash` is derived **in-circuit** from its public components (audience, request digest, challenge window, registry root, policy hash) and is an output, never a prover-supplied input. `nullifier = Poseidon2(credentialCommitment, challengeId)` is the gate's audit-linkage key for a (credential, challenge) pair — Groth16 proofs are re-randomizable, so proof bytes cannot serve that role. It does **not** detect a resubmission under a _new_ challenge for the same request; that is prevented by challenge consumption plus the gate's request record (see Gate policy) |
| 5   | Execution      | Gate policy (below)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |

Credential leaf (`leaf == credentialCommitment`), following the
`agent-identity` sub-hash layout:

```
identityHash  = Poseidon2(vendorId, Poseidon1(repSecret))
authorityHash = Poseidon2(roleHash, legalNameHash)
lifecycleHash = Poseidon4(status, validFrom, validUntil, registeredAt)
credentialCommitment = Poseidon4(identityHash, authorityHash, lifecycleHash, salt)
```

Time bindings (all 64-bit ranged):

```
validFrom <= challengeIssuedAt < challengeExpiresAt <= validUntil
registeredAt <= requestReceivedAt <= challengeIssuedAt
```

Every time value (private and public) is range-bound with
`Num2Bits(64)` before any comparison: without it, a field element of
the form `r-k` wraps through the comparators' internal decomposition
and reads as a very small timestamp.

`isFirst` is not a free flag (v1.1): `oldAccountHash` is no longer public, so
`isFirst` is tied to the gate-fixed `oldAccountAtRest` — `isFirst = 1` ⇒
`oldAccountAtRest = 0` (first registration, the old fields are not bound), `isFirst = 0` ⇒
`oldAccountAtRest ≠ 0` and the binding opens in-circuit from the real old fields + the nonce.

**What the prover must hold for the old account (normative):**

- **Account change (`isFirst = 0`)** — the plaintext fields of the registered
  (old) account: bank code, branch code, account type, account number and
  holder name. The circuit opens `oldAccountHash` from them; a bundle that
  carries only the hash cannot produce a witness (the constraint
  `oldAccountAtRest = Poseidon3(1104, Poseidon6(1101, old fields), r)` fails).
- **First registration (`isFirst = 1`)** — the all-zero old tuple
  (`EMPTY_OLD_ACCOUNT` in `circuits/src/derivations.ts`). The circuit does
  not bind the old fields here, but it still folds `Poseidon6(1101, old
fields)` into `auditRef`, so there has to be one agreed value: both the
  prover and the gate use `EMPTY_OLD_ACCOUNT_HASH = Poseidon6(1101, 0, 0, 0,
0, 0)` as the old-account hash. Any other tuple yields an `auditRef` the
  gate's recomputation rejects (fail-closed).

## Operational definitions (normative for gate/registry implementers)

- **Role hash**: `requiredRoleHash = Poseidon1(toScalar("lemma:role:account-change"))`,
  where `toScalar` is the SDK's `commitments.toScalar` (for strings:
  SHA-256 of the UTF-8 bytes, mod r) — the same function production
  code already uses, so issuers and gates derive the identical value
  by construction. Golden value:
  `2666895405497814583936866908763331297856096727475110877642173956138533085004`
  (pinned by a test). Do not substitute the raw-bytes convention used
  by some circuit test helpers (UTF-8 bytes as a big-endian integer);
  it derives a different value. The value is a _policy_ decision by
  the gate operator; changing it is a policy change and must be
  reflected in `policyHash`. Registry and gate must be configured
  with the same value — the test fixture uses this operational value.
- **Domain tags** (v1 assignments, to be promoted to a central
  registry): `1101` account tuple, `1102`/`1103` context branches.
  `attestationCommitment` (Poseidon5) and `nullifier` (Poseidon2) are
  currently untagged; they are registered here together with the
  tagged uses so a future registry can assign tags consistently.
- **requestDigest**: a digest of the change request as received,
  computed by the gate. If it is derived from a SHA-256 of the request
  bytes, the 256-bit value must be injected into the field with an
  injective multi-limb encoding — never by a plain `mod r` reduction,
  which does not preserve identity.
- **Normalization**: account fields are parsed as fixed-width decimals
  off-circuit (leading zeros preserved). The holder name must be
  normalized (kana width, legal-name form) by _one_ shared normalizer
  used by both the registry (for `legalNameHash`) and the prover (for
  `holderNameHash`); that normalizer is not part of this package yet.
  A mismatch causes false rejections (an availability failure), not a
  soundness failure — but it must be specified before production use.
- **Attestation scope**: `attestationCommitment` does not include
  `requestReceivedAt`; a downstream consumer that needs the receipt
  time must read it from the gate's request record, not from the
  attestation.

## Gate policy (off-circuit, part of the design)

The circuit alone is not acceptance. The gate must:

1. Fix every GateInput itself (registry root at challenge issuance,
   account hashes from the stopped request and its own current records,
   request digest, timestamps, policy hash) — never take them from the
   prover.
2. Deliver the challenge only via the contact channel registered
   _before_ the change request. Knowing the challenge is not evidence
   of identity; key possession is.
3. Verify the bank evidence itself. v1.1: `bankEvidenceHash` is a private
   witness, folded into the audit value `auditRef` (it is not public). The
   gate recomputes `auditRef` from its own plaintext + the nonce and checks
   it against the output; it does not prove the evidence's truth.
4. Judge expiry at the gate-recorded submission time. Set
   `challengeExpiresAt` so it also encodes any procedural waiting
   period (e.g. the month-end payment procedure's rule that a change
   is only reflected after a waiting period counted from the
   registration date) — the circuit has no separate hook for it.
5. Record the `nullifier` only when a submission is accepted; retries
   for the same challenge before acceptance are allowed. At commit
   time, re-check root freshness / revocation epoch and challenge
   expiry, consume the challenge atomically together with registering
   **exactly** the account whose hash was proven, and keep comparing
   that hash in downstream payment checks.

## What this does not prove

- That the account exists on the bank's ledger — the evidence source
  carries that truth.
- That the representative was not deceived into approving.
- That the initial registry enrollment was correct. Security moves
  from "doubt every monthly email" to "make enrollment and key custody
  strict".
- Privacy is not an adoption claim. Public signals are for off-chain
  gate verification only: an unsalted account hash is brute-forceable
  and **must not be published on-chain**. The same applies to
  `bankEvidenceHash`: if the underlying evidence is a low-entropy
  value (e.g. a short code in a transaction memo), its hash in the
  public signals is brute-forceable too, so archived public signals
  can leak the evidence preimage. A salted-commitment variant for
  external Proof Cards is future work.
- Key possession is `Poseidon1(secret)` (the `agent-identity`
  precedent), not a signature scheme. For production use with real
  bank accounts, plan a migration to signature-based authorization
  (EdDSA over the context) so approvals are non-repudiable
  authorizations rather than key-possession proofs.

## v1.1 changes (self-review of v1)

- `contextHash` changed from a prover-supplied public input to an
  in-circuit derivation (output).
- Registration-time ordering (`registeredAt <= requestReceivedAt`)
  is now constrained, not just stated in prose.
- `bankEvidenceHash` reclassified from GateInput to ProvenInput with
  an explicit two-step gate check.
- `isFirst` bound to `IsZero(oldAccountHash)`.
- Merkle checker: boolean-constrained quadratic-mux version only.
- Role checked against a gate-fixed `requiredRoleHash` public input
  (the `role-spend-limit` pattern) instead of a magic constant.
- Credential leaf layout fully specified.
- Nullifier's role corrected: deduplication key, not replay
  prevention by itself.

## v1.1 — challenge-bound audit (issue #1244)

The earlier self-issued "v1.1" above kept the raw account fingerprints in
the public inputs, so a bank/branch-fixed search could recover an account
number. This change (interface v1.1) replaces that without any master
salted secret:

- `oldAccountHash` / `newAccountHash` / `bankEvidenceHash` / `requestDigest`
  removed from the public inputs; they are private witnesses.
- A per-request nonce `bindingSalt` (r) is issued and kept by the gate's
  request record, delivered to the prover via `GET /api/gate-card/{ref}`,
  and **never** becomes a public signal, an D1 value, or verifier-side state.
- The old account is bound in-circuit: the new public input
  `oldAccountAtRest = Poseidon3(1104, oldAccountHash, r)` opens from the
  real old fields. The gate fixes it per request (the nonce is per request,
  so it is not a value stored in the tree). **The credential leaf layout is
  unchanged from v1.0** (`credentialCommitment`, see above), so existing
  registry roots and Merkle paths stay valid; what a v1.0-era registration
  lacks is the old account's plaintext on the prover side (see "What the
  prover must hold" above).
- One audit output `auditRef = Poseidon5(1105, r, newAccountHash,
oldAccountHash, bankEvidenceHash)` replaces the public hashes; only the
  gate (plaintext + r) can recompute it for a post-hoc check.
- `requestDigest` folded into the context as `Poseidon2(requestDigest, r)`.
- Public signals: **16** (4 outputs + 12 inputs). Only high-entropy values
  (root, commitment, role, vendor, nonce-bound old-account value, times,
  policy) remain public.
- `isFirst` is tied to `oldAccountAtRest` rather than to a now-private
  `oldAccountHash`.

The daily-proof circuit (`clubs.nippo.v1`) is out of scope.

## Post-review fixes (Kilo review of PR #1171)

- Root `pnpm-lock.yaml` updated with this package's importer (CI was
  failing at `pnpm install`).
- All time values are now `Num2Bits(64)` range-bound before
  comparison (field-wrap values `r-k` previously slipped through the
  ordering checks).
- Circuit header documents the prover-selected (`credentialCommitment`)
  and gate-derived (`isFirst`) public inputs.
- Tests: build-artifact skip guard (sibling pattern), non-zero-index
  Merkle path, time-window / revocation / cross-vendor negatives,
  verify-level tampering of more public signals, and the field-wrap
  regression cases.

## Build & test

```sh
cd circuits
npm install
npm run build   # requires circom; uses cauldron phase2 like sibling packages
npm test        # skips with a notice when build artifacts are absent
```

Trusted setup:

- **Phase 1** is the public Hermez / Polygon zkEVM powers of tau
  (`powersOfTau28_hez_final_15.ptau`). `build.sh` pins its blake2b-512
  digest and stops when the download or the digest check fails. It never
  generates a phase 1 locally: a single local contribution would leave the
  toxic waste on the build machine, and the Nitro attestation does not
  cover phase 1.
- **Phase 2** (`zkey contribute`) runs in AWS Nitro Enclaves through
  `cauldron phase2`; the final zkey is written only after the attestation
  verifies against the approved PCRs (`packages/cauldron`).

`scripts/*.ts` are type-checked with `pnpm type-check` from the package
root (after a workspace `pnpm install` and building `@lemmaoracle/sdk` /
`@lemmaoracle/spec`).

## Layout

```
circuits/src/account-change.circom        the circuit
circuits/src/derivations.ts               TS mirror of the leaf/tree derivations (shared by test + seed)
circuits/src/prover.ts                    prover input build + the 16 expected public signals (v1.1)
circuits/test/account-change.test.ts      positive + negative cases
circuits/test/prover.test.ts              prover-input checks + a real proof (when built)
circuits/scripts/build.sh                 compile + groth16 setup
scripts/register-circuit.ts               register with the Lemma API (wasm + zkey + vkey)
scripts/seed-demo-vendor.ts               TEST-ONLY demo vendor bundle (pnpm seed:demo-vendor)
scripts/prove-account-change.ts           real Groth16 prover for a CLUBS proof card (pnpm prove)
demo-vendor.example.json                  committed example of one seed run (TEST-ONLY)
```

## Integration contract (CLUBS side)

The shared reference the CLUBS-side Proof Gate integration codes against.
The CLUBS-side implementation lives in a separate PR (clubsx). **The
submission page (web UI) is a follow-up task** — this section covers only
the core (circuit, scripts, contract).

### Public signal order (16 signals, v1.1)

snarkjs `publicSignals` are ordered **4 outputs → declaration order in
`main { public [...] }`**. v1.1 (issue #1244) removes the account
fingerprints and the bank-evidence hash from the public set: only
high-entropy values remain. The nonce `bindingSalt` is a **private** input
and never appears here.

| index | signal                  | kind                                                                            |
| ----- | ----------------------- | ------------------------------------------------------------------------------- |
| 0     | `contextHash`           | output (derived in-circuit; folds `Poseidon2(requestDigest, r)`)                |
| 1     | `attestationCommitment` | output (= Poseidon3(contextHash, credentialCommitment, auditRef))               |
| 2     | `auditRef`              | output (= Poseidon5(1105, r, newAccountHash, oldAccountHash, bankEvidenceHash)) |
| 3     | `nullifier`             | output (= Poseidon2(credentialCommitment, challengeId))                         |
| 4     | `registryRoot`          | GateInput                                                                       |
| 5     | `credentialCommitment`  | prover-chosen (bound by Merkle inclusion in `registryRoot`)                     |
| 6     | `requiredRoleHash`      | GateInput                                                                       |
| 7     | `vendorId`              | GateInput                                                                       |
| 8     | `oldAccountAtRest`      | GateInput (= Poseidon3(1104, oldAccountHash, r); 0 for a first registration)    |
| 9     | `isFirst`               | GateInput (tied to oldAccountAtRest, see above)                                 |
| 10    | `audienceHash`          | GateInput                                                                       |
| 11    | `requestReceivedAt`     | GateInput                                                                       |
| 12    | `challengeId`           | GateInput                                                                       |
| 13    | `challengeIssuedAt`     | GateInput                                                                       |
| 14    | `challengeExpiresAt`    | GateInput                                                                       |
| 15    | `policyHash`            | GateInput                                                                       |

### CLUBS-side endpoints (implemented on the CLUBS side)

- `GET /api/gate-card/{ref}` → the submission payload:

  ```json
  {
    "card": {
      "clubName": "…",
      "caseTitle": "…",
      "payeeName": "…",
      "runLabel": "…",
      "expiresAt": "…",
      "issuerDomain": "…",
      "gate": {
        "circuitId": "account-change-v1.1",
        "registryRoot": "<decimal field element>",
        "vendorId": "<decimal field element>",
        "requiredRoleHash": "<decimal field element>",
        "audience": "<string>",
        "policy": "<string>",
        "requestCanonical": "<string>",
        "requestReceivedAt": 1760000000,
        "challengeId": "…",
        "challengeIssuedAt": 1760000000,
        "challengeExpiresAt": 1760100000,
        "isFirst": true,
        "bindingSalt": "<decimal field element: the per-request nonce r>",
        "oldAccountAtRest": "<decimal field element: 0 for a first registration>"
      }
    }
  }
  ```

  - `audience` / `policy` / `requestCanonical` arrive as **strings**. The
    prover side converts them to field elements with the SDK's
    `commitments.toScalar` (string = SHA-256 mod r) and then builds
    `audienceHash` / `policyHash` / `requestDigest`.
  - **v1.1**: `bindingSalt` (the per-request nonce) and
    `oldAccountAtRest` are the gate's private-to-the-prover handoff. The
    nonce is delivered through this endpoint only (never a public signal,
    never in D1, never stored verifier-side — the gate keeps it in its own
    request record). `newAccountHash` / `bankEvidenceHash` are never sent;
    the prover derives all account hashes from its own plaintext.

- `POST /api/gate-card/{ref}` with body `{ proof, publicSignals }` →
  `{ ok: true }` or 4xx. `publicSignals` is a string array in the order
  above.

### Two-stage verification (per Gate policy, around consumption)

1. **stage 1 — proof verification**: `POST {workers}/v1/proofs/verify`
   with `{circuitId, proof, publicSignals}` → valid.
2. **stage 2 — original-evidence + audit check (v1.1)**: recompute
   `auditRef = Poseidon5(1105, r, newAccountHash, oldAccountHash, bankEvidenceHash)`
   from the gate's own plaintext and the nonce `r`, and require it to equal
   signal [2]; match the bank evidence against the bank-side record. For a
   first registration (`isFirst = 1`) `oldAccountHash` is
   `EMPTY_OLD_ACCOUNT_HASH` — not `0`. Do this
   **before consuming the challenge**. This is the only place the plaintext
   account meets the proof — the gate's request record.
3. Once both pass, atomically consume the challenge, record the
   `nullifier`, and register **exactly** the account bound by `auditRef`.

### Operational order

1. `cd circuits && npm install && npm run build` — produces wasm / zkey /
   **`account-change_vkey.json`**, plus the Cauldron evidence
   (`account-change_final.zkey.attestation.cbor` / `.pcrs.json`) next to
   the zkey. Copy the two evidence files to
   `attestations/account-change-v1.1/` and commit them
2. `npx tsx scripts/register-circuit.ts` — uploads **all 3 artifacts
   including the vkey** (wasm, zkey, vkey) to Pinata and calls
   `circuits.register` as `account-change-v1.1`. Without the vkey, neither
   the workers `POST /v1/proofs/verify` nor the `@lemmaoracle/verify`
   resolver can obtain the verification key from `artifact.location.vkey`,
   and every proof fails verification (the script refuses to register
   without a vkey). It also refuses when the local vkey is not the
   16-signal v1.1 build, when the Cauldron evidence is missing, or when
   the id is already registered (a registration cannot be replaced)
3. `pnpm seed:demo-vendor` → copy `registryRoot` / `vendorId` /
   `requiredRoleHash` / `oldAccountHash` from
   `demo-vendor.example.json` into the CLUBS-side environment variables
   (⚠ TEST-ONLY)
4. Issuer domain: publish `oid=<orgIdentityDocHash>` in the TXT record
   `_lemma.<domain>` and run `seed:domain-dns` from `packages/feeds`
   (until `oid=` reaches the TXT record, it can be pinned with
   `ORG_IDENTITY_DOC_HASH`); re-run `seed:org-identity` from
   `packages/roles` **within 24 hours** (issuer verification rejects
   stale timestamps)
5. Generate a proof for a CLUBS-issued card (next section) and submit it
   from the card page. CLUBS must run with `GATE_PSEUDO_PROOF=0` for the
   real path; while it is `1`, only pseudo proofs are accepted.

### Prover (first path: script)

`scripts/prove-account-change.ts` turns the demo bundle + a CLUBS proof
card + the vendor's new account + bank evidence into a real Groth16
proof. It refuses to write a proof whose 16 signals differ from the
values it derives, and verifies the result against the local vkey before
writing.

```sh
cd packages/account-change

# 1. get a card from CLUBS (a stopped payment's 証明を求める in prerelease)
#    → https://prerelease.clubs.place/api/gate-card/{ref}

# 2. prove
pnpm prove \
  --challenge https://prerelease.clubs.place/api/gate-card/{ref} \
  --number 7654321 \
  --out account-change-proof.json

# 3. either paste account-change-proof.json into /proof-card/{ref}
#    (「実証明 JSON を貼って送る」), or let the script post it:
pnpm prove --challenge … --number 7654321 --submit
```

Inputs:

- `--bundle` — `demo-vendor.example.json` (default). It carries the
  credential (secret, role, legal name, lifecycle, Merkle path) and the
  registered old account. If CLUBS was re-seeded, `registryRoot` changes
  and the script stops with the re-seed steps — request a new card.
- `--challenge` — the `GET /api/gate-card/{ref}` payload (a file, `-`
  for stdin, or a URL). Fixed inputs, the challenge window and the
  canonical request all come from here.
- `--bank/--branch/--type/--number/--holder` — the **new** account. The
  holder must normalize to the credential's legal name (holder binding);
  the default is that legal name.
- `--evidence` / `--evidence-hash` — the bank-side evidence. The default
  is the 照合番号 shown on the proof card (`displayedRefOf(ref)`: first
  10 alphanumerics, uppercase), hashed with `toScalar` — the same
  correspondence the pseudo flow used (`fieldScalarOf(bankEvidence)` on
  the CLUBS side). Pass `--evidence` to hash another text.
- `--out` — `{ circuitId, ref?, proof, publicSignals }` (the submission
  page and `POST /api/gate-card/{ref}` accept it as-is).
- `--no-verify` skips the local vkey check (not recommended);
  `--verbose` prints the proof JSON.

The pure input build and the gate/bundle cross-checks live in
`circuits/src/prover.ts` and are pinned by `circuits/test/prover.test.ts`
(the proof case runs when the circuit is built). `toScalar` is the SDK's
`commitments.toScalar`; the script asserts the local mirror agrees before
proving.

Browser-side proving (the vendor makes the proof in their own browser) is
future work: the same `buildProverInput` can feed a snarkjs-in-browser
prover once the wasm/zkey are served, but nothing in this package depends
on a Node-only API beyond file/CLI plumbing.

### Circuit registration (vkey required)

Server-side verification (the workers `POST /v1/proofs/verify` and
`@lemmaoracle/verify`) both obtain the Groth16 verification key from
`artifact.location.vkey`. **A circuit registered without its vkey can
produce proofs that all fail verification** (the generation and
verification keys diverge). `register-circuit.ts` uploads all three
artifacts together and stops with an explicit error when the vkey is
missing (run build.sh first).

### Demo vendor (TEST-ONLY)

```sh
pnpm seed:demo-vendor          # == npx tsx scripts/seed-demo-vendor.ts
# → writes demo-vendor.example.json and prints the same JSON to stdout
```

`demo-vendor.example.json` is ⚠ **test-only — never use in production**.
It is derived deterministically from fixed demo keys (e.g. the
`DEMO_VENDOR_SECRET` default `demo-vendor-secret-1`), so it cannot be
used for a production registry or real accounts. The derivations (leaf,
Merkle, account hash) use the **same shared module** as the circuit
tests (`circuits/src/derivations.ts`), so they cannot drift from the
tests.

Public values the CLUBS (gate) side fixes from this bundle:

| value              | origin                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------ |
| `registryRoot`     | root of a depth-20 Poseidon Merkle tree (a single leaf = credentialCommitment, at index 0)                               |
| `vendorId`         | `Poseidon1(toScalar("lemma:vendor:demo"))` (a fixed demo tag; the circuit accepts any value)                             |
| `requiredRoleHash` | `Poseidon1(toScalar("lemma:role:account-change"))` (the golden value in the circuit tests; asserted by the script)       |
| `oldAccountHash`   | `Poseidon6(1101, …)` over the `oldAccount` fields — the gate records this as `oldAccountHash` until the first submission |

Environment variables (all with defaults; TEST-ONLY): `DEMO_VENDOR_SECRET` /
`DEMO_VENDOR_SALT` / `DEMO_ROLE_NAME` / `DEMO_LEGAL_NAME` / `DEMO_OLD_BANK` /
`DEMO_OLD_BRANCH` / `DEMO_OLD_TYPE` / `DEMO_OLD_NUMBER` / `DEMO_OLD_HOLDER` /
`DEMO_NOW` (ms; the time base). Times are `validFrom = now−30d` /
`validUntil = now+365d` / `registeredAt = now−30d` (unix seconds), so
**re-running changes registryRoot** — reconfigure the gate side after a
re-run. Name normalization is trim + ASCII uppercase (a demo convention;
combinations where `holderNameHash === legalNameHash` does not hold fail
at startup).
