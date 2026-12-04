import { describe, it, expect, vi, beforeEach } from "vitest";

const h = vi.hoisted(() => ({
  lemmaCreate: vi.fn(),
  payFetch: vi.fn(),
  lemmaClient: { sentinel: "client" },
  fetcher: vi.fn(),
}));

vi.mock("@lemmaoracle/sdk", () => ({ create: h.lemmaCreate }));
vi.mock("./pay-fetch.js", () => ({ payFetch: h.payFetch }));

import { create } from "./create.js";

const DEFAULT_API_BASE = "https://trust402.lemma.workers.dev";

describe("create", () => {
  beforeEach(() => {
    h.lemmaCreate.mockReset();
    h.payFetch.mockReset();
    h.lemmaCreate.mockReturnValue(h.lemmaClient);
    h.payFetch.mockReturnValue(h.fetcher);
  });

  it("uses plain fetch with default apiBase when getSigner is omitted", () => {
    create({ apiKey: "k" });

    expect(h.payFetch).not.toHaveBeenCalled();
    expect(h.lemmaCreate).toHaveBeenCalledTimes(1);
    expect(h.lemmaCreate).toHaveBeenCalledWith(
      { apiKey: "k", apiBase: DEFAULT_API_BASE },
      undefined,
    );
  });

  it("honours an explicit apiBase when getSigner is omitted", () => {
    create({ apiKey: "k", apiBase: "http://localhost:8787" });

    expect(h.payFetch).not.toHaveBeenCalled();
    expect(h.lemmaCreate).toHaveBeenCalledWith(
      { apiKey: "k", apiBase: "http://localhost:8787" },
      undefined,
    );
  });

  it("wires payFetch and passes the fetcher to the Lemma SDK when getSigner is present", () => {
    const getSigner = vi.fn();
    const onPayment = vi.fn();

    create({ apiKey: "k", getSigner, onPayment, maxAmountMicroUsdc: 9000 });

    expect(h.payFetch).toHaveBeenCalledWith({
      getSigner,
      onPayment,
      maxAmountMicroUsdc: 9000,
      apiBase: DEFAULT_API_BASE,
    });
    expect(h.lemmaCreate).toHaveBeenCalledWith(
      { apiKey: "k", apiBase: DEFAULT_API_BASE },
      h.fetcher,
    );
  });

  it("does not leak Trust402-only options into the Lemma SDK config", () => {
    const getSigner = vi.fn();
    const onPayment = vi.fn();

    create({ apiKey: "k", getSigner, onPayment, maxAmountMicroUsdc: 9000 });

    const sdkConfig = h.lemmaCreate.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(Object.keys(sdkConfig).sort()).toEqual(["apiBase", "apiKey"]);
  });

  it("returns exactly what the Lemma SDK returns", () => {
    create({ apiKey: "k" });

    expect(create({ apiKey: "k" })).toBe(h.lemmaClient);
  });
});
