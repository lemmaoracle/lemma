/**
 * 業務の例の、課題ごとのまとまり。一覧（templates/UseCasesIndexV14.astro）の並びと件数、
 * 個別のページの「近い業務の例」は、どちらもここから作る。題は原稿（posts の use-cases/）を使う。
 * 例を足す・外すときは、ここの slugs を直す。
 */
import type { Locale } from "../i18n/translations";

export interface UseCaseTaskGroup {
  readonly anchor: string;
  readonly heading: Readonly<Record<Locale, string>>;
  readonly slugs: ReadonlyArray<string>;
}

export const USE_CASE_TASK_GROUPS: ReadonlyArray<UseCaseTaskGroup> = [
  {
    anchor: "people",
    heading: { ja: "本人・資格・許認可を確かめる", en: "Check people, qualifications and permits" },
    slugs: [
      "kyc-aml-selective-disclosure",
      "age-eligibility-verification",
      "qualified-worker-attestation",
      "supplier-credential-verification",
      "benefit-eligibility-proof",
    ],
  },
  {
    anchor: "partners",
    heading: { ja: "取引先・顧客・部品の情報を受け渡す", en: "Share facts about partners, customers and parts" },
    slugs: [
      "counterparty-screening",
      "customer-flag-need-to-know",
      "supply-chain-component-provenance",
      "supply-chain-esg",
    ],
  },
  {
    anchor: "records",
    heading: { ja: "社内の記録を、あとから確かめる", en: "Check internal records later" },
    slugs: [
      "long-term-contract-record",
      "internal-control-approval-proof",
      "incident-response-record",
    ],
  },
  {
    anchor: "ai",
    heading: { ja: "AI に使わせる・任せる", en: "Let AI use data and act" },
    slugs: [
      "ai-document-isolation",
      "ai-audit-log-proof",
      "agent-expense-approval",
      "agent-procurement",
      "agent-api-billing",
    ],
  },
];
