#!/usr/bin/env bash
#
# Compile the account-change circuit and run the groth16 trusted setup.
# Prerequisite: circom + the circuits/ npm dependencies.
#
set -euo pipefail

CIRCUIT_NAME="account-change"
SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SRC_DIR="$SCRIPT_DIR/src"
BUILD_DIR="$SCRIPT_DIR/build"
PTAU_DIR="$BUILD_DIR/ptau"
CIRCOMLIB_DIR="$SCRIPT_DIR/node_modules"
SNARKJS="npx snarkjs"

# Depth-20 Poseidon Merkle + commitment hashes compile to 9,738 R1CS
# constraints (v1.1), so phase-1 powers of tau must cover 2^15.
PTAU_POWER=15
PTAU="$PTAU_DIR/pot${PTAU_POWER}_final.ptau"
# Phase 1 is the public Hermez / Polygon zkEVM ceremony (snarkjs README,
# "Powers of Tau" table). The file is pinned by its blake2b-512 digest, so
# the mirror it is downloaded from is not trusted.
PTAU_URL="https://circom.info/powersOfTau28_hez_final_${PTAU_POWER}.ptau"
PTAU_B2SUM="982372c867d229c236091f767e703253249a9b432c1710b4f326306bfa2428a17b06240359606cfe4d580b10a5a1f63fbed499527069c18ae17060472969ae6e"

mkdir -p "$BUILD_DIR" "$PTAU_DIR"

command -v circom >/dev/null 2>&1 || {
  echo "✗ circom not found" >&2
  exit 1
}

echo "→ compiling $CIRCUIT_NAME"
circom "$SRC_DIR/$CIRCUIT_NAME.circom" \
  --r1cs \
  --wasm \
  --sym \
  -l "$CIRCOMLIB_DIR" \
  -o "$BUILD_DIR"

echo "→ constraint info"
$SNARKJS r1cs info "$BUILD_DIR/$CIRCUIT_NAME.r1cs"

# Phase 1 — powers of tau.
#
# There is deliberately no "generate locally" fallback. A phase 1 made by
# one local contribution leaves its toxic waste (tau, alpha, beta) with
# this machine, and whoever holds it can forge proofs for every circuit
# set up on top of it — the Nitro attestation only covers phase 2. If the
# download or the digest check fails, the build stops.
if [ ! -f "$PTAU" ]; then
  echo "→ downloading powers of tau (2^${PTAU_POWER})"
  curl -fL "$PTAU_URL" -o "$PTAU.part"
  mv "$PTAU.part" "$PTAU"
fi

echo "→ checking the powers-of-tau digest (blake2b-512)"
PTAU_ACTUAL="$(b2sum "$PTAU" | cut -d' ' -f1)"
[ "$PTAU_ACTUAL" = "$PTAU_B2SUM" ] || {
  echo "✗ $PTAU is not powersOfTau28_hez_final_${PTAU_POWER}.ptau" >&2
  echo "  expected $PTAU_B2SUM" >&2
  echo "  actual   $PTAU_ACTUAL" >&2
  echo "  Remove the file (and any pot*_0000/0001.ptau next to it) and re-run." >&2
  exit 1
}

echo "→ groth16 setup"
$SNARKJS groth16 setup \
  "$BUILD_DIR/$CIRCUIT_NAME.r1cs" \
  "$PTAU" \
  "$BUILD_DIR/${CIRCUIT_NAME}_0000.zkey"

cauldron phase2 --circuit "$BUILD_DIR/$CIRCUIT_NAME" --ptau "$PTAU"

echo "→ exporting verification key"
$SNARKJS zkey export verificationkey \
  "$BUILD_DIR/${CIRCUIT_NAME}_final.zkey" \
  "$BUILD_DIR/${CIRCUIT_NAME}_vkey.json"

echo "✓ $CIRCUIT_NAME built → $BUILD_DIR"
