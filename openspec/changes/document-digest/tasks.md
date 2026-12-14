## 1. SDK (packages/sdk)

- [x] 1.1 `src/crypto.ts`: add `DigestInput`, `DigestOutput` and `digest`, reusing the derivation `encrypt` uses (SHA3-256 docHash, `computeCidV1Raw`)
- [x] 1.2 `src/index.ts`: export `digest` from the root entry next to `encrypt`

## 2. Tests

- [x] 2.1 Known-answer vectors for empty bytes and `hello world`
- [x] 2.2 `digest` of an `encrypt` ciphertext equals the `docHash` / `cid` that `encrypt` returned

## 3. Docs

- [x] 3.1 README: plaintext documents section

## 4. Validate

- [x] 4.1 `pnpm --filter @lemmaoracle/sdk test` / `lint` / `type-check`
- [x] 4.2 `openspec validate document-digest`
