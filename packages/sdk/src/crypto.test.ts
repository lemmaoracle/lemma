import { describe, it, expect } from "vitest";
import { create } from "./client.js";
import { encrypt, decrypt, digest, derivePublicKey } from "./crypto.js";
import { secp256k1 } from "@noble/curves/secp256k1";
import { bytesToHex } from "@noble/hashes/utils";

describe("encrypt", () => {
  const client = create({ apiBase: "http://localhost:8787" });

  it("returns docHash starting with 0x and a cid starting with bafkrei", async () => {
    const privKey = secp256k1.utils.randomPrivateKey();
    const holderPubKey = "0x" + bytesToHex(secp256k1.getPublicKey(privKey, true));

    const result = await encrypt(client, {
      payload: { age: 25, country: "JP" },
      holderKey: holderPubKey,
    });

    expect(result.docHash).toMatch(/^0x[a-f0-9]{64}$/);
    expect(result.cid).toMatch(/^bafkrei/);
    expect(result.ciphertext).toBeTruthy();
  });

  it("produces different docHash for different payloads", async () => {
    const privKey = secp256k1.utils.randomPrivateKey();
    const holderPubKey = "0x" + bytesToHex(secp256k1.getPublicKey(privKey, true));

    const a = await encrypt(client, { payload: { x: 1 }, holderKey: holderPubKey });
    const b = await encrypt(client, { payload: { x: 2 }, holderKey: holderPubKey });
    expect(a.docHash).not.toBe(b.docHash);
  });

  it("roundtrip encrypt/decrypt recovers the original payload", async () => {
    const privKey = secp256k1.utils.randomPrivateKey();
    const holderPubKey = "0x" + bytesToHex(secp256k1.getPublicKey(privKey, true));

    const originalPayload = { age: 25, country: "JP", name: "Alice" };

    const result = await encrypt(client, {
      payload: originalPayload,
      holderKey: holderPubKey,
    });

    const decrypted = await decrypt({
      ciphertext: result.ciphertext,
      holderPrivateKey: "0x" + bytesToHex(privKey),
    });

    expect(decrypted.payload).toEqual(originalPayload);
  });

  it("rejects with invalid holderKey format", async () => {
    let error: Error | undefined;
    try {
      await encrypt(client, {
        payload: { x: 1 },
        holderKey: "invalid-key",
      });
    } catch (e) {
      error = e as Error;
    }

    expect(error).toBeDefined();
    expect(error?.message).toBe("Invalid secp256k1 public key");
  });

  it("accepts compressed public key without 0x prefix", async () => {
    const privKey = secp256k1.utils.randomPrivateKey();
    const holderPubKey = bytesToHex(secp256k1.getPublicKey(privKey, true));

    const result = await encrypt(client, {
      payload: { x: 1 },
      holderKey: holderPubKey,
    });

    expect(result.docHash).toMatch(/^0x[a-f0-9]{64}$/);
    expect(result.cid).toMatch(/^bafkrei/);
  });
});

describe("digest", () => {
  const client = create({ apiBase: "http://localhost:8787" });

  // Known answers: SHA3-256 (FIPS 202) and CIDv1-raw (sha2-256) of the bytes.
  it.each([
    {
      name: "empty bytes",
      bytes: new Uint8Array(),
      docHash: "0xa7ffc6f8bf1ed76651c14756a061d662f580ff4de43b49fa82d80a4b80f8434a",
      cid: "bafkreihdwdcefgh4dqkjv67uzcmw7ojee6xedzdetojuzjevtenxquvyku",
    },
    {
      name: '"hello world"',
      bytes: new TextEncoder().encode("hello world"),
      docHash: "0x644bcc7e564373040999aac89e7622f3ca71fba1d972fd94a31c3bfbf24e3938",
      cid: "bafkreifzjut3te2nhyekklss27nh3k72ysco7y32koao5eei66wof36n5e",
    },
  ])("returns the known docHash and cid for $name", async ({ bytes, docHash, cid }) => {
    expect(await digest(client, { bytes })).toEqual({ docHash, cid });
  });

  it("returns the same output for the same bytes, whatever the client", async () => {
    const bytes = new TextEncoder().encode("hello world");
    const other = create({ apiBase: "http://localhost:9999", apiKey: "key" });

    expect(await digest(other, { bytes })).toEqual(await digest(client, { bytes }));
  });

  it("matches the docHash and cid encrypt derives from its ciphertext bytes", async () => {
    const holderKey = bytesToHex(secp256k1.getPublicKey(secp256k1.utils.randomPrivateKey(), true));
    const enc = await encrypt(client, { payload: { age: 25, country: "JP" }, holderKey });

    const bytes = Uint8Array.from(Buffer.from(enc.ciphertext, "base64"));

    expect(await digest(client, { bytes })).toEqual({ docHash: enc.docHash, cid: enc.cid });
  });
});

describe("derivePublicKey", () => {
  it("returns the compressed public key matching @noble/curves output", () => {
    const privKey = secp256k1.utils.randomPrivateKey();
    const privHex = bytesToHex(privKey);
    const expected = bytesToHex(secp256k1.getPublicKey(privKey, true));

    expect(derivePublicKey(privHex)).toBe(expected);
  });

  it("accepts 0x-prefixed private key", () => {
    const privKey = secp256k1.utils.randomPrivateKey();
    const privHex = "0x" + bytesToHex(privKey);
    const expected = bytesToHex(secp256k1.getPublicKey(privKey, true));

    expect(derivePublicKey(privHex)).toBe(expected);
  });

  it("returns a 66-char hex string (33 bytes compressed)", () => {
    const privKey = secp256k1.utils.randomPrivateKey();
    const pub = derivePublicKey(bytesToHex(privKey));

    expect(pub).toHaveLength(66);
    expect(pub).toMatch(/^0[23][0-9a-f]{64}$/);
  });
});

describe("decrypt", () => {
  it("decrypts with the same private key that was used for encryption", async () => {
    const privKey = secp256k1.utils.randomPrivateKey();
    const holderPubKey = "0x" + bytesToHex(secp256k1.getPublicKey(privKey, true));

    const originalPayload = { test: "data", number: 42 };

    const client = create({ apiBase: "http://localhost:8787" });
    const result = await encrypt(client, {
      payload: originalPayload,
      holderKey: holderPubKey,
    });

    const decrypted = await decrypt({
      ciphertext: result.ciphertext,
      holderPrivateKey: "0x" + bytesToHex(privKey),
    });

    expect(decrypted.payload).toEqual(originalPayload);
  });

  it("throws error for invalid ciphertext", async () => {
    let error: Error | undefined;
    try {
      await decrypt({
        ciphertext: "invalid-base64",
        holderPrivateKey: "0x" + bytesToHex(secp256k1.utils.randomPrivateKey()),
      });
    } catch (e) {
      error = e as Error;
    }

    expect(error).toBeDefined();
  });

  it("throws error for ciphertext that is too short", async () => {
    const shortCiphertext = "AAAAAAAA"; // Too short to contain ephemeralPubKey + nonce + ciphertext

    let error: Error | undefined;
    try {
      await decrypt({
        ciphertext: shortCiphertext,
        holderPrivateKey: "0x" + bytesToHex(secp256k1.utils.randomPrivateKey()),
      });
    } catch (e) {
      error = e as Error;
    }

    expect(error).toBeDefined();
    expect(error?.message).toBe("Encrypted document too short");
  });
});
