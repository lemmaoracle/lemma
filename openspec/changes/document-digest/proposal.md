## Why

`documents.register` takes a `docHash` and a `cid`, but the SDK derives them
only inside `encrypt` — for encrypted documents, and non-deterministically
(fresh ephemeral key and nonce per call). A caller registering a plaintext
document has no canonical derivation to call, so the two fields end up
holding ad-hoc strings that nobody else can recompute from the document.

## What Changes

- Add `digest` to `@lemmaoracle/sdk`: the plaintext counterpart of `encrypt`.
  It takes the document bytes and returns `{ docHash, cid }`, derived exactly
  as `encrypt` derives them from its ciphertext bytes — with no key, no
  randomness and no network I/O.
- Export `digest` from the SDK root entry, next to `encrypt`.

This is a derivation callers can adopt, not a rule the registry enforces:
`documents.register` keeps accepting any `docHash` / `cid`.

## Capabilities

### New Capabilities

- `document-digest`: deterministic derivation of `docHash` and `cid` from
  document bytes in the SDK

### Modified Capabilities

(none)

## Impact

- **lemma `packages/sdk`**: `src/crypto.ts` (`digest`, `DigestInput`,
  `DigestOutput`), `src/index.ts` (root export), tests, README
- **Out of scope**: `packages/spec` types and OpenAPI, workers validation of
  `docHash` / `cid`, any handling of documents already registered with
  values derived otherwise
