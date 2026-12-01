import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  getBazaarStatusEmitter,
  parseBazaarStatus,
  setBazaarStatusEmitterForTesting,
} from "./bazaar-status-emitter.js";
import type { BazaarStatusEvent } from "./bazaar-status-emitter.js";

const fixtureEvent: BazaarStatusEvent = {
  routePath: "/attest",
  schema: "s-v1",
  category: "Inference",
  status: "accepted",
  rawHeader: "status=accepted",
  observedAt: "2026-01-01T00:00:00.000Z",
};

beforeEach(() => {
  setBazaarStatusEmitterForTesting(undefined);
  vi.spyOn(console, "info").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  setBazaarStatusEmitterForTesting(undefined);
  delete (globalThis as { LEMMA_BAZAAR_EMITTER?: string }).LEMMA_BAZAAR_EMITTER;
});

describe("parseBazaarStatus", () => {
  it("maps pending and processing to processing, failed to rejected", () => {
    expect(parseBazaarStatus("status=pending")).toBe("processing");
    expect(parseBazaarStatus("status=processing")).toBe("processing");
    expect(parseBazaarStatus("status=failed")).toBe("rejected");
    expect(parseBazaarStatus("status=rejected")).toBe("rejected");
  });

  it("is case-insensitive", () => {
    expect(parseBazaarStatus("STATUS=Accepted")).toBe("accepted");
  });

  it("accepts quoted values", () => {
    expect(parseBazaarStatus('status="rejected"')).toBe("rejected");
  });

  it("tolerates whitespace around the equals sign", () => {
    expect(parseBazaarStatus("status = processing")).toBe("processing");
  });

  it("finds status after separators", () => {
    expect(parseBazaarStatus("bazaar;status=processing")).toBe("processing");
    expect(parseBazaarStatus("x=1,status=failed")).toBe("rejected");
    expect(parseBazaarStatus("status=accepted,foo=bar")).toBe("accepted");
  });

  it("returns unknown for an empty value, a missing key, or an empty string", () => {
    expect(parseBazaarStatus("status=")).toBe("unknown");
    expect(parseBazaarStatus("foo=bar")).toBe("unknown");
    expect(parseBazaarStatus("")).toBe("unknown");
  });

  it("REGRESSION: does not truncate a digit-suffixed token", () => {
    expect(parseBazaarStatus("status=pending2")).toBe("unknown");
  });

  it("REGRESSION: rejects a token with trailing punctuation", () => {
    expect(parseBazaarStatus("status=accepted!")).toBe("unknown");
  });

  it("treats a hyphenated unknown token as one token", () => {
    expect(parseBazaarStatus("status=pending-x")).toBe("unknown");
  });
});

describe("getBazaarStatusEmitter", () => {
  it("defaults to the console emitter when the env is unset", () => {
    getBazaarStatusEmitter().emit(fixtureEvent);
    expect(console.info).toHaveBeenCalledTimes(1);
    const firstArg = vi.mocked(console.info).mock.calls[0]?.[0] ?? "";
    expect(JSON.parse(firstArg as string)).toEqual(
      expect.objectContaining({
        msg: "bazaar_extension_response",
        route: "/attest",
        schema: "s-v1",
        category: "Inference",
        status: "accepted",
        raw: "status=accepted",
      }),
    );
  });

  it("returns the console emitter for LEMMA_BAZAAR_EMITTER=console", () => {
    vi.stubEnv("LEMMA_BAZAAR_EMITTER", "console");
    getBazaarStatusEmitter().emit(fixtureEvent);
    expect(console.info).toHaveBeenCalledTimes(1);
  });

  it("returns a silent emitter for LEMMA_BAZAAR_EMITTER=noop", () => {
    vi.stubEnv("LEMMA_BAZAAR_EMITTER", "noop");
    expect(() => getBazaarStatusEmitter().emit(fixtureEvent)).not.toThrow();
    expect(getBazaarStatusEmitter().emit(fixtureEvent)).toBeUndefined();
    expect(console.info).not.toHaveBeenCalled();
  });

  it("warns and falls back to console for an unknown emitter name", () => {
    vi.stubEnv("LEMMA_BAZAAR_EMITTER", "datadog");
    const emitter = getBazaarStatusEmitter();
    expect(console.warn).toHaveBeenCalledTimes(1);
    expect(vi.mocked(console.warn).mock.calls[0]?.[0]).toMatch(
      /unknown LEMMA_BAZAAR_EMITTER="datadog"/,
    );
    emitter.emit(fixtureEvent);
    expect(console.info).toHaveBeenCalledTimes(1);
  });

  it("caches the first resolution and ignores later env changes", () => {
    vi.stubEnv("LEMMA_BAZAAR_EMITTER", "noop");
    const a = getBazaarStatusEmitter();
    vi.stubEnv("LEMMA_BAZAAR_EMITTER", "console");
    const b = getBazaarStatusEmitter();
    expect(b).toBe(a);
    b.emit(fixtureEvent);
    expect(console.info).not.toHaveBeenCalled();
  });

  it("reads LEMMA_BAZAAR_EMITTER from globalThis when process.env does not provide it", () => {
    (globalThis as { LEMMA_BAZAAR_EMITTER?: string }).LEMMA_BAZAAR_EMITTER =
      "noop";
    getBazaarStatusEmitter().emit(fixtureEvent);
    expect(console.info).not.toHaveBeenCalled();
  });
});

describe("setBazaarStatusEmitterForTesting", () => {
  it("injects the mock returned by the getter", () => {
    const captured: BazaarStatusEvent[] = [];
    const mock = {
      emit: (event: BazaarStatusEvent): void => {
        captured.push(event);
      },
    };
    setBazaarStatusEmitterForTesting(mock);
    expect(getBazaarStatusEmitter()).toBe(mock);
    getBazaarStatusEmitter().emit(fixtureEvent);
    expect(captured).toHaveLength(1);
  });

  it("passing undefined restores env-based resolution", () => {
    const captured: BazaarStatusEvent[] = [];
    const mock = {
      emit: (event: BazaarStatusEvent): void => {
        captured.push(event);
      },
    };
    setBazaarStatusEmitterForTesting(mock);
    setBazaarStatusEmitterForTesting(undefined);
    vi.stubEnv("LEMMA_BAZAAR_EMITTER", "noop");
    expect(getBazaarStatusEmitter()).not.toBe(mock);
    getBazaarStatusEmitter().emit(fixtureEvent);
    expect(console.info).not.toHaveBeenCalled();
  });
});
