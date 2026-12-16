# account-change-v1.1 — trusted-setup evidence

Evidence for the zkey registered as `account-change-v1.1`. Phase 2
(`snarkjs zkey contribute`) ran inside an AWS Nitro Enclave through
`cauldron phase2` on 2026-12-14 (run-id `lts-mxn7b525-3e719b7b`).

| file                                         | what it is                                                      |
| -------------------------------------------- | --------------------------------------------------------------- |
| `account-change_final.zkey.attestation.cbor` | Nitro attestation document (COSE_Sign1) for the contribution    |
| `account-change_final.zkey.pcrs.json`        | PCR0/1/2 and build-input hashes the parent recorded for the EIF |

## What was built

| artifact                                   | sha256                                                             |
| ------------------------------------------ | ------------------------------------------------------------------ |
| `account-change.r1cs`                      | `5c7bc4f6865c8da79a55a6d6ff2bb9e998971ca2232076aef08e14ef2cc77a2d` |
| `account-change.wasm`                      | `58ab61a94955cd01803d589d30d38cf50c82fdc953e7e18e2ae8ad0a16cb4a6f` |
| `account-change_0000.zkey` (phase 2 input) | `ec6aca15a786cae0dbbc855ea7371a594c4a993e74c74e5613bab6ea9fe6c8bd` |
| `account-change_final.zkey`                | `3fabc44c8870b943d6e4099aebba545d30d6bdc51277bfb8dce11d76c9c65437` |
| `account-change_vkey.json`                 | `826b5a1800dd7b861f3da163cad5e904f8c52cc5d20a7f3676ca48c8c6505c6f` |

- 9,738 constraints, 12 public inputs + 4 outputs (16 public signals).
- Phase 1: `powersOfTau28_hez_final_15.ptau` (public Hermez ceremony),
  blake2b-512
  `982372c867d229c236091f767e703253249a9b432c1710b4f326306bfa2428a17b06240359606cfe4d580b10a5a1f63fbed499527069c18ae17060472969ae6e`.
- Enclave image PCRs (the golden manifest in `packages/cauldron/enclave/expected-pcrs.json`
  at the time, approved in #1294):
  - PCR0 `a507e1b983d7484308d14c52e4dd96abbbcc5a8f6cc643603400062edf72ac4b558af52e2443c93299bdba26bc54ca9d`
  - PCR1 `4b4d5b3661b3efc12920900c80e126e4ce783c522de6c02a2a5bf7af3a2b9327b86776f188e4be1c1c404a129dbda493`
  - PCR2 `0e76b73eaf49dd76dbf800fffc7591a2212d116165859fc776b67fa3b1c60adb058aeb1730664948e87e8363ca558ff8`

## Re-verifying

The attestation nonce is `sha256(zkey_0000) || sha256(zkey_final)`, so the
check needs both zkeys. `zkey_0000` is reproducible: `snarkjs groth16
setup` is deterministic for a given r1cs and ptau, and gives the sha256
above.

```sh
cd packages/account-change/circuits
npm install
# compile + phase 1 + groth16 setup only (stop before `cauldron phase2`),
# or run the same three commands from scripts/build.sh by hand
circom src/account-change.circom --r1cs --wasm --sym -l node_modules -o build
npx snarkjs groth16 setup build/account-change.r1cs build/ptau/pot15_final.ptau build/account-change_0000.zkey

# fetch the registered zkey (GET /v1/circuits/account-change-v1.1 → artifact.location.zkey)
# and save it as build/account-change_final.zkey, then:
cauldron verify \
  --attestation ../attestations/account-change-v1.1/account-change_final.zkey.attestation.cbor \
  --pcrs ../attestations/account-change-v1.1/account-change_final.zkey.pcrs.json \
  --zkey-in build/account-change_0000.zkey \
  --zkey-out build/account-change_final.zkey \
  --now 1797248568787   # the attestation time (2026-12-14T11:42:48Z); omit inside the freshness window
npx snarkjs zkey verify build/account-change.r1cs build/ptau/pot15_final.ptau build/account-change_final.zkey
```

`cauldron verify` checks the COSE signature and certificate chain up to
the pinned AWS Nitro root, PCR0/1/2 against the golden manifest, the
build-input hashes, the nonce, and the timestamp. It needs no AWS access.

The trust root is AWS Nitro (see `packages/cauldron/README.md`, "Trust-model
limits").
