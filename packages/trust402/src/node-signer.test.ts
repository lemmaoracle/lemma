import { describe, it, expect } from "vitest";
import { verifyTypedData } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { nodeSigner } from "./node-signer.js";

const PRIVATE_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
const EXPECTED_ADDRESS = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
const USDC_BASE_SEPOLIA = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";

describe("nodeSigner", () => {
  it("derives the viem account address from the private key", () => {
    const signer = nodeSigner(PRIVATE_KEY);
    const account = privateKeyToAccount(PRIVATE_KEY as `0x${string}`);
    expect(signer.address).toBe(account.address);
    expect(signer.address).toBe(EXPECTED_ADDRESS);
  });

  it("answers eth_chainId with Base Sepolia (0x14a34)", async () => {
    const signer = nodeSigner(PRIVATE_KEY);
    await expect(
      signer.provider.request({ method: "eth_chainId" }),
    ).resolves.toBe("0x14a34");
  });

  it("answers eth_accounts with the signer address", async () => {
    const signer = nodeSigner(PRIVATE_KEY);
    await expect(
      signer.provider.request({ method: "eth_accounts" }),
    ).resolves.toEqual([EXPECTED_ADDRESS]);
  });

  it("rejects eth_signTypedData_v4 with a use-signTypedData hint", async () => {
    const signer = nodeSigner(PRIVATE_KEY);
    await expect(
      signer.provider.request({ method: "eth_signTypedData_v4" }),
    ).rejects.toThrow("eth_signTypedData_v4 not available (use signTypedData)");
  });

  it("rejects unsupported RPC methods", async () => {
    const signer = nodeSigner(PRIVATE_KEY);
    await expect(
      signer.provider.request({ method: "eth_sendTransaction" }),
    ).rejects.toThrow("Unsupported RPC method: eth_sendTransaction");
  });

  it("exposes a native signTypedData function", () => {
    const signer = nodeSigner(PRIVATE_KEY);
    expect(typeof signer.signTypedData).toBe("function");
  });

  it("signs EIP-712 payloads that verify against the signer address", async () => {
    const signer = nodeSigner(PRIVATE_KEY);
    const domain = {
      name: "USDC",
      version: "2",
      chainId: 84532,
      verifyingContract: USDC_BASE_SEPOLIA,
    } as const;
    const types = {
      TransferWithAuthorization: [
        { name: "from", type: "address" },
        { name: "to", type: "address" },
        { name: "value", type: "uint256" },
        { name: "validAfter", type: "uint256" },
        { name: "validBefore", type: "uint256" },
        { name: "nonce", type: "bytes32" },
      ],
    } as const;
    const message = {
      from: EXPECTED_ADDRESS,
      to: `0x${"1".repeat(40)}`,
      value: "5000",
      validAfter: "0",
      validBefore: "9999999999",
      nonce: `0x${"ab".repeat(32)}`,
    } as const;

    const signTypedData = signer.signTypedData;
    if (signTypedData === undefined) throw new Error("nodeSigner must expose signTypedData");
    const signature = await signTypedData({
      domain,
      types,
      primaryType: "TransferWithAuthorization",
      message,
    });

    expect(signature).toMatch(/^0x[0-9a-f]{130}$/);
    await expect(
      verifyTypedData({
        address: EXPECTED_ADDRESS,
        domain,
        types,
        primaryType: "TransferWithAuthorization",
        message,
        signature,
      }),
    ).resolves.toBe(true);
  });

  it("produces different signatures for different messages", async () => {
    const signer = nodeSigner(PRIVATE_KEY);
    const domain = {
      name: "USDC",
      version: "2",
      chainId: 84532,
      verifyingContract: USDC_BASE_SEPOLIA,
    } as const;
    const types = {
      TransferWithAuthorization: [
        { name: "from", type: "address" },
        { name: "to", type: "address" },
        { name: "value", type: "uint256" },
        { name: "validAfter", type: "uint256" },
        { name: "validBefore", type: "uint256" },
        { name: "nonce", type: "bytes32" },
      ],
    } as const;
    const baseMessage = {
      from: EXPECTED_ADDRESS,
      to: `0x${"1".repeat(40)}`,
      validAfter: "0",
      validBefore: "9999999999",
      nonce: `0x${"ab".repeat(32)}`,
    } as const;

    const signTypedData = signer.signTypedData;
    if (signTypedData === undefined) throw new Error("nodeSigner must expose signTypedData");
    const sigA = await signTypedData({
      domain,
      types,
      primaryType: "TransferWithAuthorization",
      message: { ...baseMessage, value: "5000" },
    });
    const sigB = await signTypedData({
      domain,
      types,
      primaryType: "TransferWithAuthorization",
      message: { ...baseMessage, value: "5001" },
    });

    expect(sigA).not.toBe(sigB);
  });
});
