## Context

`encrypt(client, { payload, holderKey })` returns `{ docHash, cid, ciphertext,
algorithm }`, where `docHash = "0x" + hex(SHA3-256(bytes))` and `cid` is the
CIDv1-raw (sha2-256, base32) of the same bytes — the bytes being the
ciphertext wire format. `digest` exposes that derivation for bytes the
caller already has.

The code is a few lines; the public interface is the part that has to last
(`docs/architecture/design-principles.md`, "Naming for longevity"), so the
decisions below are about the signature.

## Goals / Non-Goals

**Goals:**

- One canonical, deterministic way to get `docHash` and `cid` for a
  plaintext document
- An interface consistent with `encrypt`, so the two are interchangeable at
  the same step of the registration flow

**Non-Goals:**

- Enforcing the derivation in the registry, or migrating existing documents
- Choosing a serialization for structured data (bytes in, nothing else)
- Hash or codec configurability

## Decisions

### D1: `digest(client, input): Promise<output>` — the shape of `encrypt`

```ts
digest(client: LemmaClient, input: DigestInput): Promise<DigestOutput>
```

Every step that produces input for `documents.register` (`encrypt`,
`prepare`) is `(client, input) => Promise<output>`. `digest` replaces
`encrypt` at that step, so it takes the same shape:

- **Promise** — the function is synchronous today, as `encrypt` is. A
  Promise keeps room for streamed input or a platform (async) hash
  implementation without a breaking change.
- **Input object** — room for optional fields later, as
  `EncryptInput.algorithm` already is.
- **`client`** — not read; reserved exactly as in `encrypt` and `prepare`.

Alternative considered: a synchronous positional helper, `digest(bytes)`,
like `canonicalSort` or `poseidon`. Rejected: it could never become async or
grow options without a break, and it would give the two sibling entry points
different calling conventions.

### D2: the input is `bytes: Uint8Array`

Content addressing is defined over bytes, and `bytes` is already the SDK's
name for serialized content (`CanonicalOutput.bytes`), so the output of
`canonicalSort(value)` can be passed to `digest` as is.

Alternative considered: `payload`, the field name in `EncryptInput`.
Rejected: in this SDK `payload` is a structured value that the callee
serializes (`EncryptInput.payload`, `PrepareInput.payload`). Reusing the name
for raw bytes would give one name two meanings, and would suggest `digest`
picks a serialization. It does not: serialization stays with the caller.

Only `Uint8Array` is accepted. Widening the input later is non-breaking;
narrowing is not.

### D3: the output is exactly `{ docHash, cid }`

Same names and formats as `EncryptOutput` and `RegisterDocumentRequest`, so
the result can be spread into `documents.register`. No other fields: adding
one later is non-breaking.

### D4: same module, no new exported helper

`digest` lives in `crypto.ts` beside `encrypt` and reuses its private
`computeCidV1Raw`; nothing internal is widened. `DigestInput` /
`DigestOutput` are declared beside `EncryptInput` / `EncryptOutput` and, like
them, are not re-exported from the root entry.

## Risks / Trade-offs

- [The `cid` is CIDv1-raw over the whole byte string, i.e. one block. For
  content larger than one IPFS chunk (256 KiB by default) `ipfs add` builds a
  chunked DAG with a different root CID] → Inherited from `encrypt`; the
  `cid` here is an identifier derived from the content, not a claim about how
  the content is stored.
- [For structured data the result depends on how the caller serialized it] →
  Documented: serialize deterministically first, e.g. with `canonicalSort`.
