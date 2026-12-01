import { describe, expect, it } from "vitest";
import type { RouteConfig as BaseRouteConfig } from "@x402/core/server";
import {
  assertDiscoverableConfigured,
  isLemmaRouteConfig,
} from "./routeConfig.js";

const baseConfig: BaseRouteConfig = {
  accepts: {
    scheme: "exact",
    payTo: "0x000000000000000000000000000000000000dEaD",
    price: "$0.07",
    network: "eip155:8453",
  },
};

describe("isLemmaRouteConfig", () => {
  it("returns false for a plain base config with no lemma keys", () => {
    expect(isLemmaRouteConfig(baseConfig)).toBe(false);
  });

  it("returns true when any single lemma key is present", () => {
    const lemmaEntries: ReadonlyArray<readonly [string, unknown]> = [
      ["discoverable", true],
      ["schema", "test-v1"],
      ["bazaarCategory", "Inference"],
      ["bazaarSubTags", ["verifiable-ai"]],
      ["bazaarDescription", "For AI agents that need per-call attestations."],
      [
        "bazaarInputSchemaRef",
        "https://schemas.lemma.frame00.com/bazaar/in.json",
      ],
      [
        "bazaarOutputSchemaRef",
        "https://schemas.lemma.frame00.com/bazaar/out.json",
      ],
    ];
    for (const [key, value] of lemmaEntries) {
      expect(
        isLemmaRouteConfig({ ...baseConfig, [key]: value } as BaseRouteConfig),
      ).toBe(true);
    }
  });

  it("returns true when a lemma key exists with an undefined value", () => {
    expect(
      isLemmaRouteConfig({
        ...baseConfig,
        discoverable: undefined,
      } as BaseRouteConfig),
    ).toBe(true);
  });

  it("returns true for a fully configured discoverable route", () => {
    expect(
      isLemmaRouteConfig({
        ...baseConfig,
        discoverable: true,
        schema: "test-v1",
        bazaarCategory: "Inference",
        bazaarSubTags: ["verifiable-ai"],
        bazaarDescription: "For AI agents that need per-call attestations.",
        bazaarInputSchemaRef: "https://schemas.lemma.frame00.com/bazaar/in.json",
        bazaarOutputSchemaRef:
          "https://schemas.lemma.frame00.com/bazaar/out.json",
      } as BaseRouteConfig),
    ).toBe(true);
  });
});

describe("assertDiscoverableConfigured", () => {
  it("does not throw when bazaarDescription is exactly 256 chars", () => {
    const cfg = {
      ...baseConfig,
      discoverable: true,
      schema: "test-v1",
      bazaarCategory: "Inference" as const,
      bazaarDescription: "x".repeat(256),
    };
    expect(() => assertDiscoverableConfigured(cfg)).not.toThrow();
  });
});
