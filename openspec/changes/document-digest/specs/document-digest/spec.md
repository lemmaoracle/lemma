## ADDED Requirements

### Requirement: digest derives docHash and cid from document bytes

The SDK MUST export `digest(client, input)` from its root entry. Given
`input.bytes` (a `Uint8Array`), it MUST resolve to an object with exactly two
fields: `docHash`, the SHA3-256 of the bytes as `0x` followed by 64 lowercase
hex characters, and `cid`, the CIDv1 of the bytes with the raw codec and a
sha2-256 multihash in base32 multibase.

#### Scenario: Known bytes

- **WHEN** `digest` is called with the UTF-8 bytes of `hello world`
- **THEN** it resolves to `docHash`
  `0x644bcc7e564373040999aac89e7622f3ca71fba1d972fd94a31c3bfbf24e3938` and
  `cid` `bafkreifzjut3te2nhyekklss27nh3k72ysco7y32koao5eei66wof36n5e`

#### Scenario: Empty bytes

- **WHEN** `digest` is called with zero bytes
- **THEN** it resolves to `docHash`
  `0xa7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a` and
  `cid` `bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku`

### Requirement: digest is deterministic and local

`digest` MUST use no key and no randomness, MUST perform no network I/O, and
MUST NOT depend on the client it is given. The same bytes MUST always yield
the same output.

#### Scenario: Repeated calls

- **WHEN** `digest` is called twice with the same bytes
- **THEN** both calls resolve to the same `docHash` and `cid`

### Requirement: digest and encrypt share one derivation

For the bytes of a ciphertext produced by `encrypt`, `digest` MUST return the
`docHash` and `cid` that `encrypt` returned for it.

#### Scenario: Ciphertext bytes

- **WHEN** a payload is encrypted with `encrypt` and the base64-decoded
  `ciphertext` is passed to `digest`
- **THEN** `digest` resolves to the `docHash` and `cid` of the `encrypt`
  result
