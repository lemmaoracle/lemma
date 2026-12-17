/**
 * 業務の例のページ「使い方」の3手順。業務の型ごとに1組だけ持つ。
 *
 * 以前は全ページに「記録を入力して保存 → 相手がリンクを開く」を出しており、
 * AI への委任や決済のように、システムが実行の前に止める業務と合わなかった。
 * 型は4つ。文は新しい6つのユースケースのページ（config/usecases-v48）と
 * 同じ事柄だけを書く。
 *
 *   record    記録・書類が、登録したときのままかを確かめる（既定）
 *   check     原本を渡さず、条件を満たすかだけを確かめる
 *   authority AI に任せた役割と上限を、実行の前に確かめる
 *   data      AI やシステムが使う前に、元のデータを確かめる
 */
import type { Locale } from "../i18n/translations";

type Kind = "record" | "check" | "authority" | "data";

interface Step {
  readonly t: string;
  readonly d: string;
}
export interface UseCaseSteps {
  readonly heading: string;
  readonly steps: ReadonlyArray<Step>;
}

const KIND: Readonly<Record<string, Kind | undefined>> = {
  "agent-api-billing": "authority",
  "agent-expense-approval": "authority",
  "agent-procurement": "authority",
  "agent2agent-settlement": "authority",
  "agentic-payment-fraud": "authority",
  "delegated-treasury": "authority",
  "multi-agent-workflows": "authority",
  "x402-commerce": "authority",

  "age-eligibility-verification": "check",
  "benefit-eligibility-proof": "check",
  "cbam-supplier-attestation": "check",
  "counterparty-screening": "check",
  "credential-presentation": "check",
  "customer-flag-need-to-know": "check",
  "eudr-traceability": "check",
  "kyc-aml-selective-disclosure": "check",
  "lp-claim-attestation": "check",
  "public-procurement-attestation": "check",
  "qualified-worker-attestation": "check",
  "store-network-compliance": "check",
  "supplier-credential-verification": "check",
  "supply-chain-esg": "check",
  "work-fitness-attestation": "check",

  "ai-document-isolation": "data",
  "defi-bridge-verification": "data",
  "prompt-injection-detection": "data",
  "rag-content-provenance": "data",
  "rag-source-attestation": "data",
};

const STEPS: Readonly<Record<Kind, Readonly<Record<Locale, UseCaseSteps>>>> = {
  record: {
    ja: {
      heading: "記録に証明を付けて、あとから確かめる。",
      steps: [
        { t: "記録ができたら、登録する", d: "いまのシステムから、記録の指紋を登録します。記録の本文は送りません。" },
        { t: "記録は、手元で保管する", d: "保管の場所も、これまでの運用もそのままです。" },
        { t: "必要なときに、照らし合わせる", d: "手元の記録が登録したときのままかを、相手も確かめられます。" },
      ],
    },
    en: {
      heading: "Register a record, then check it later.",
      steps: [
        { t: "Register it when it is made", d: "Your current system registers the record's fingerprint. The contents are not sent." },
        { t: "Keep the record where it is", d: "Where you store it and how you work stay the same." },
        { t: "Compare when you need to", d: "The other party can also check that the record is the same as when it was registered." },
      ],
    },
  },
  check: {
    ja: {
      heading: "原本を渡さず、条件だけを確かめる。",
      steps: [
        { t: "発行元が、署名する", d: "資格や照合の結果など、確かめたい事柄に発行元が署名します。" },
        { t: "必要な条件だけを、証明にする", d: "「条件を満たす」ことだけを示す証明を作ります。元の値は含みません。" },
        { t: "受け取る側が、検証する", d: "条件を満たすかどうかだけが分かります。検証にアカウントは要りません。" },
      ],
    },
    en: {
      heading: "Check the condition without receiving the original.",
      steps: [
        { t: "The issuer signs", d: "The issuer signs the facts to be checked, such as a qualification or a screening result." },
        { t: "Prove only the condition needed", d: "Create a proof that shows only that the condition is met. The original values are not included." },
        { t: "The recipient verifies", d: "They learn only whether the condition is met. No account is needed to verify." },
      ],
    },
  },
  authority: {
    ja: {
      heading: "AI が実行する前に、任せた範囲を確かめる。",
      steps: [
        { t: "役割と上限を決めて、任せる", d: "担当の部門が、AI に任せる役割と金額の上限を決めて、資格を発行します。" },
        { t: "AI が、依頼に証明を付ける", d: "支払いや操作を頼むときに、任された範囲の内であることの証明を添えます。" },
        { t: "システムが、実行の前に検証する", d: "範囲の内なら進め、超えていれば止めます。止まったものは人が判断します。" },
      ],
    },
    en: {
      heading: "Check the AI's authority before it acts.",
      steps: [
        { t: "Set the role and limit", d: "The team in charge sets the role and spending limit for the AI and issues a credential." },
        { t: "The AI attaches a proof", d: "When it requests a payment or an action, it adds a proof that it is within that authority." },
        { t: "The system verifies before acting", d: "Within the limit, it proceeds. Over the limit, it stops and a person decides." },
      ],
    },
  },
  data: {
    ja: {
      heading: "使う前に、元のデータを確かめる。",
      steps: [
        { t: "元のデータを、登録する", d: "発行元が、データの指紋や必要な事実を登録します。" },
        { t: "証明を添えて渡す", d: "AI やシステムに渡すときに、その証明を一緒に付けます。" },
        { t: "検証してから、使う", d: "受け取ったシステムが証明を確かめ、通ったものだけを使います。" },
      ],
    },
    en: {
      heading: "Check the source data before using it.",
      steps: [
        { t: "Register the source data", d: "The issuer registers the data's fingerprint or the facts needed." },
        { t: "Pass it on with a proof", d: "The proof goes along when the data is handed to an AI or a system." },
        { t: "Verify, then use", d: "The receiving system checks the proof and uses only what passes." },
      ],
    },
  },
};

export function getUseCaseKind(slug: string): Kind {
  return KIND[slug] ?? "record";
}

export function getUseCaseSteps(slug: string, locale: Locale): UseCaseSteps {
  return STEPS[getUseCaseKind(slug)][locale];
}
