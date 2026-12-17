/**
 * Use case detail — HIDE → PROVE hero / §2 device content.
 *
 * Per slug, the two concise one-liners the v3 template frames as
 * "what stays hidden" and "what gets proven". Sourced originally from each
 * use case's thesis / cardSummary; refined in copy review.
 *
 * Each phrase carries both locales. `getUseCaseHideProve(slug, locale)`
 * resolves to a flat `{ hide, prove }` pair for the requested language.
 * Slugs with no entry render no device — the §2 surface falls back to the
 * derived approach prose (and the hero falls back to thesis + abstract).
 *
 * The shape stays writer-friendly: one short phrase each, no punctuation
 * tail, no overlapping vocabulary across the two cells.
 */
import type { Locale } from "../i18n/translations";

/** Resolved (single-locale) pair the templates consume. */
export interface HideProvePair {
  /** Concise list of what does NOT leave the holder's side. */
  readonly hide: string;
  /** Concise predicate that DOES travel across the boundary. */
  readonly prove: string;
}

interface L10n {
  readonly ja: string;
  readonly en: string;
}
interface HideProveL10n {
  readonly hide: L10n;
  readonly prove: L10n;
}

const USE_CASE_HIDE_PROVE: Readonly<Record<string, HideProveL10n | undefined>> = {
  "kyc-aml-selective-disclosure": {
    hide: { ja: "氏名・住所・生年月日・本人確認書類", en: "name, address, date of birth and ID documents" },
    prove: { ja: "本人確認の条件を満たしている", en: "the identity-check conditions are met" },
  },
  "age-eligibility-verification": {
    hide: { ja: "生年月日・本人確認書類", en: "date of birth and ID documents" },
    prove: { ja: "販売できる年齢である", en: "old enough to buy" },
  },
  "qualified-worker-attestation": {
    hide: { ja: "受講記録・成績・個人の履歴", en: "training records, grades and personal history" },
    prove: { ja: "必要な資格を持っている", en: "holds the qualification needed" },
  },
  "supplier-credential-verification": {
    hide: { ja: "証書の原本・審査の記録", en: "original certificates and audit records" },
    prove: { ja: "許認可・認証が有効期限内である", en: "the permit or certificate is within its validity period" },
  },
  "benefit-eligibility-proof": {
    hide: { ja: "所得・世帯・住まいの詳細", en: "income, household and residence details" },
    prove: { ja: "受給の条件を満たしている", en: "the conditions for the benefit are met" },
  },
  "counterparty-screening": {
    hide: { ja: "判定の理由・スコア・照会の履歴", en: "the reasons, score and query history" },
    prove: { ja: "審査の基準を満たしている", en: "meets the screening criteria" },
  },
  "customer-flag-need-to-know": {
    hide: { ja: "印を付けた理由・経緯・スコア", en: "the reason, history and score behind the flag" },
    prove: { ja: "必要な対応区分（要注意／通常）", en: "the handling category (flagged / normal)" },
  },
  "supply-chain-component-provenance": {
    hide: { ja: "仕入先の取引の情報・原価", en: "the supplier's trading information and costs" },
    prove: { ja: "部品の記録が、登録したときから変わっていない", en: "the part's record has not changed since it was registered" },
  },
  "supply-chain-esg": {
    hide: { ja: "原価・調達数量・取引先の情報", en: "costs, purchase volumes and trading partners" },
    prove: { ja: "原産地や排出量の項目が、発行元の署名した内容である", en: "the origin and emissions items are what the issuer signed" },
  },
  "long-term-contract-record": {
    hide: { ja: "契約の本文・見積の明細", en: "the contract text and quote details" },
    prove: { ja: "契約の記録が、登録したときから変わっていない", en: "the contract record has not changed since it was registered" },
  },
  "internal-control-approval-proof": {
    hide: { ja: "承認の内容・承認した人・社内の規程", en: "the approval contents, approver and internal rules" },
    prove: { ja: "承認の記録が、登録したときから変わっていない", en: "the approval record has not changed since it was registered" },
  },
  "incident-response-record": {
    hide: { ja: "顧客の情報・対応の詳細", en: "customer information and response details" },
    prove: { ja: "対応の記録が、登録したときから変わっていない", en: "the response record has not changed since it was registered" },
  },
  "ai-document-isolation": {
    hide: { ja: "文書の原本・関係のない項目", en: "the original document and unrelated items" },
    prove: { ja: "AI に渡した項目が、発行元の署名した内容である", en: "the items given to the AI are what the issuer signed" },
  },
  "ai-audit-log-proof": {
    hide: { ja: "プロンプト・入力データ・出力の本文", en: "the prompt, input data and output text" },
    prove: { ja: "AI の判断の記録が、登録したときから変わっていない", en: "the record of the AI decision has not changed since it was registered" },
  },
  "agent-expense-approval": {
    hide: { ja: "経費の明細・上限の金額", en: "expense details and the limit amount" },
    prove: { ja: "任された役割と上限の内である", en: "within the assigned role and limit" },
  },
  "agent-procurement": {
    hide: { ja: "予算・上限の金額・取引先のデータ", en: "the budget, limit amount and supplier data" },
    prove: { ja: "任された役割と上限の内である", en: "within the assigned role and limit" },
  },
  "agent-api-billing": {
    hide: { ja: "API キー・上限の金額", en: "the API key and limit amount" },
    prove: { ja: "任された役割と上限の内である", en: "within the assigned role and limit" },
  },
};

export function getUseCaseHideProve(slug: string, locale: Locale): HideProvePair | undefined {
  const entry = USE_CASE_HIDE_PROVE[slug];
  if (!entry) return undefined;
  return { hide: entry.hide[locale], prove: entry.prove[locale] };
}
