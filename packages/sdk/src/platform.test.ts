import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  utf8ToBytes,
  bytesToUtf8,
  hexToBytes,
  bytesToHex,
  toBase64,
  sha256Bytes,
  sha256Hex,
  randomBytes,
  randomHex,
  ensureBufferPolyfill,
  ensureUrlCreateObjectUrlPolyfill,
} from "./platform.js";

describe("utf8ToBytes / bytesToUtf8", () => {
  it("round-trips a multi-byte string", () => {
    const input = ">日本語テスト<";
    expect(bytesToUtf8(utf8ToBytes(input))).toBe(input);
  });

  it("encodes an empty string to a length-0 Uint8Array", () => {
    const result = utf8ToBytes("");
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBe(0);
  });

  it("decodes an ArrayBuffer", () => {
    const input = ">日本語テスト<";
    const copy = Uint8Array.from(utf8ToBytes(input));
    expect(bytesToUtf8(copy.buffer as ArrayBuffer)).toBe(input);
  });
});

describe("hexToBytes", () => {
  it('decodes "000aff" to [0, 10, 255]', () => {
    expect(Array.from(hexToBytes("000aff"))).toEqual([0, 10, 255]);
  });

  it('strips a "0x" prefix', () => {
    expect(Array.from(hexToBytes("0x000aff"))).toEqual([0, 10, 255]);
  });

  it("decodes an empty string to an empty Uint8Array", () => {
    const result = hexToBytes("");
    expect(result).toBeInstanceOf(Uint8Array);
    expect(result.length).toBe(0);
  });
});

describe("bytesToHex", () => {
  it('encodes [0, 10, 255] to "000aff" (zero-padded)', () => {
    expect(bytesToHex(new Uint8Array([0, 10, 255]))).toBe("000aff");
  });

  it("encodes an empty Uint8Array to an empty string", () => {
    expect(bytesToHex(new Uint8Array([]))).toBe("");
  });
});

describe("toBase64", () => {
  it('encodes "日本語"', () => {
    expect(toBase64("日本語")).toBe("5pel5pys6Kqe");
  });

  it('encodes "abc"', () => {
    expect(toBase64("abc")).toBe("YWJj");
  });

  it("encodes an empty string to an empty string", () => {
    expect(toBase64("")).toBe("");
  });

  it("falls back to btoa when Buffer is unavailable", () => {
    const before = globalThis.Buffer;
    vi.stubGlobal("Buffer", undefined);
    try {
      expect(typeof globalThis.Buffer).toBe("undefined");
      expect(toBase64("日本語")).toBe("5pel5pys6Kqe");
      expect(toBase64("abc")).toBe("YWJj");
    } finally {
      vi.unstubAllGlobals();
    }
    expect(globalThis.Buffer).toBe(before);
  });
});

describe("sha256Bytes / sha256Hex", () => {
  it('hashes "abc" to the known digest', () => {
    expect(sha256Hex(utf8ToBytes("abc"))).toBe(
      "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
    );
  });

  it("bytes and hex exports agree and the digest is 32 bytes", () => {
    const input = utf8ToBytes("abc");
    const bytes = sha256Bytes(input);
    expect(bytes.length).toBe(32);
    expect(bytesToHex(bytes)).toBe(sha256Hex(input));
  });
});

describe("randomBytes / randomHex", () => {
  it("defaults to 32 bytes and honours an explicit length", () => {
    expect(randomBytes().length).toBe(32);
    expect(randomBytes(8).length).toBe(8);
  });

  it("returns different bytes on successive calls", () => {
    expect(bytesToHex(randomBytes(8))).not.toBe(bytesToHex(randomBytes(8)));
  });

  it("returns a 16-char lowercase hex string for 8 bytes, differing per call", () => {
    const first = randomHex(8);
    expect(first.length).toBe(16);
    expect(first).toMatch(/^[0-9a-f]{16}$/);
    expect(randomHex(8)).not.toBe(first);
    expect(randomHex().length).toBe(64);
    expect(randomHex()).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe("ensureBufferPolyfill", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("installs a working polyfill when Buffer is absent", () => {
    const before = globalThis.Buffer;
    vi.stubGlobal("Buffer", undefined);
    expect(typeof globalThis.Buffer).toBe("undefined");
    ensureBufferPolyfill();
    expect(globalThis.Buffer).toBeDefined();
    expect(String(globalThis.Buffer.from("abc").toString("hex"))).toBe("616263");
    vi.unstubAllGlobals();
    expect(globalThis.Buffer).toBe(before);
  });

  it("changes nothing when Buffer already exists", () => {
    const before = globalThis.Buffer;
    ensureBufferPolyfill();
    expect(globalThis.Buffer).toBe(before);
  });
});

describe("ensureUrlCreateObjectUrlPolyfill", () => {
  let original: typeof URL.createObjectURL;

  beforeEach(() => {
    original = URL.createObjectURL;
  });

  afterEach(() => {
    Object.assign(URL, { createObjectURL: original });
    vi.restoreAllMocks();
  });

  it("replaces a throwing stub with the shim", () => {
    const throwingStub = (): string => {
      throw new Error("URL.createObjectURL() is not implemented");
    };
    Object.assign(URL, { createObjectURL: throwingStub });
    ensureUrlCreateObjectUrlPolyfill();
    expect(URL.createObjectURL).not.toBe(throwingStub);
    expect((URL.createObjectURL as (b: Blob) => string)(new Blob([""]))).toBe("blob:snarkjs-shim");
  });

  it("leaves a working implementation untouched", () => {
    const working = (): string => "blob:real";
    Object.assign(URL, { createObjectURL: working });
    ensureUrlCreateObjectUrlPolyfill();
    expect(URL.createObjectURL).toBe(working);
  });
});
