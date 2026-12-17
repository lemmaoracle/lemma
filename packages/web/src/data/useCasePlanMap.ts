/**
 * Use-case → recommended plan (Civic / Critical / Compliance).
 *
 * DRAFT (2026-06-27) — assignments proposed from each use case's business
 * domain (pillar alone does not determine the plan). Pending product review.
 *
 *   - civic      : public-sector / B2B2G / citizen-facing services
 *   - compliance : KYC-AML, regulatory-attribute, selective disclosure, audit
 *   - critical   : business-critical operations, operational AI, agent ops,
 *                  supply-chain provenance
 *
 * Keyed by use-case slug (see data/useCases.ts). A slug absent from this map
 * renders no plan badge, so partial coverage is safe.
 */
import type { PlanKey } from "./plans";

export const USE_CASE_PLAN: Readonly<Record<string, PlanKey>> = {
  // Public sector / citizen-facing → Civic
  "benefit-eligibility-proof": "civic",

  // KYC-AML / regulatory-attribute / audit / financial → Compliance
  "kyc-aml-selective-disclosure": "compliance",
  "age-eligibility-verification": "compliance",
  "counterparty-screening": "compliance",
  "customer-flag-need-to-know": "compliance",
  "internal-control-approval-proof": "compliance",
  "qualified-worker-attestation": "compliance",
  "supplier-credential-verification": "compliance",
  "supply-chain-esg": "compliance",

  // Business-critical operations / operational AI / agent ops / supply chain → Critical
  "agent-api-billing": "critical",
  "agent-expense-approval": "critical",
  "agent-procurement": "critical",
  "ai-audit-log-proof": "critical",
  "ai-document-isolation": "critical",
  "incident-response-record": "critical",
  "long-term-contract-record": "critical",
  "supply-chain-component-provenance": "critical",
};
