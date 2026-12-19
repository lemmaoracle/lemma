/**
 * Pricing page (product hub + plans + option packs) content.
 *
 * Mirrors the solutions.ts pattern — a single typed const carrying the
 * full bilingual copy for /ja/pricing/ and /pricing/.
 *
 * Per the v4 mockup brief:
 *   - 3 enterprise plans (Civic / Critical / Compliance) widened from
 *     industry-bound to function-axis positioning.
 *   - Trust402 as the 4th developer product.
 *   - 3 Option Packs (Incident Response / Regulatory / Agent Governance)
 *     gated to Critical / Compliance Tier 2+, no standalone sale.
 *   - Compare matrix carries only the 12 standard features (Option Packs
 *     live in their own section as a separate axis).
 *   - 5-step adoption flow surfaced as customer-facing (no internal
 *     sales register).
 *
 * Terminology: 証明 / 証明層. The brand surface is "Lemma" — "Lemma
 * Oracle" is reserved for the internal tech name and not surfaced here.
 */

interface Localized<T = string> {
  readonly ja: T;
  readonly en: T;
}

export type PricingIconName =
  | "shield-alert"
  | "doc-stack"
  | "agent-network";

export type PricingFaqAudience = "common" | "enterprise" | "developer" | "agent";

type CellSpec =
  | { kind: "yes" }
  | { kind: "no" }
  | { kind: "tier"; label: Localized };

export interface PricingContent {
  readonly meta: { readonly title: Localized; readonly description: Localized };
  readonly hero: {
    readonly eyebrow: Localized;
    readonly h1Lines: Localized<readonly string[]>;
    readonly sub: Localized;
  };

  readonly enterprise: {
    readonly eyebrow: Localized;
    readonly h2Head: Localized;
    readonly h2Accent: Localized;
    readonly sub: Localized;
    readonly bestForLabel: Localized;
    readonly plans: ReadonlyArray<{
      readonly slug: "civic" | "critical" | "compliance";
      readonly segment: Localized;
      readonly name: string;
      readonly tagline: Localized;
      readonly bestFor: Localized;
      readonly tiers: ReadonlyArray<{ readonly no: string; readonly scope: Localized }>;
      readonly pricingModel: Localized;
      readonly ctaPrimary: { readonly label: Localized; readonly href: Localized };
      readonly ctaSecondary: { readonly label: Localized; readonly href: Localized };
    }>;
  };

  readonly trust402: {
    readonly eyebrow: Localized;
    readonly h2Head: Localized;
    readonly h2Accent: Localized;
    readonly sub: Localized;
    readonly name: string;
    readonly tagline: Localized;
    readonly desc: Localized;
    readonly status: Localized;
    readonly tiers: ReadonlyArray<{
      readonly name: string;
      readonly desc: Localized;
      readonly status: Localized;
    }>;
    readonly ctaPrimary: { readonly label: Localized; readonly href: Localized };
    readonly ctaSecondary: { readonly label: Localized; readonly href: Localized };
    readonly footerNote: Localized;
  };

  readonly packs: {
    readonly eyebrow: Localized;
    readonly h2Head: Localized;
    readonly h2Accent: Localized;
    readonly sub: Localized;
    readonly metaTierLabel: Localized;
    readonly metaEntryLabel: Localized;
    readonly metaScopeLabel: Localized;
    readonly items: ReadonlyArray<{
      readonly variant: "a" | "b" | "c";
      readonly letter: string;
      readonly name: Localized;
      readonly icon: PricingIconName;
      readonly goalLines: Localized<readonly string[]>;
      readonly desc: Localized;
      readonly tier: Localized;
      readonly entryOrScope: Localized;
      readonly entryKind: "entry" | "scope";
    }>;
    readonly note: Localized;
  };

  readonly compare: {
    readonly eyebrow: Localized;
    readonly h2Head: Localized;
    readonly h2Accent: Localized;
    readonly sub: Localized;
    readonly featureColLabel: Localized;
    readonly planColLabels: ReadonlyArray<string>;
    readonly rows: ReadonlyArray<{
      readonly feature: Localized;
      readonly civic: CellSpec;
      readonly critical: CellSpec;
      readonly compliance: CellSpec;
      readonly trust402: CellSpec;
    }>;
  };

  readonly adoption: {
    readonly eyebrow: Localized;
    readonly h2Head: Localized;
    readonly h2Accent: Localized;
    readonly sub: Localized;
    readonly steps: ReadonlyArray<{
      readonly no: string;
      readonly title: Localized;
      readonly meta: Localized;
    }>;
  };

  readonly faq: {
    readonly eyebrow: Localized;
    readonly h2Head: Localized;
    readonly h2Accent: Localized;
    readonly tabs: ReadonlyArray<{ readonly key: PricingFaqAudience; readonly label: Localized }>;
    readonly items: ReadonlyArray<{
      readonly audience: PricingFaqAudience;
      readonly q: Localized;
      readonly a: Localized;
    }>;
  };

  readonly visionClose: {
    readonly eyebrow: Localized;
    readonly h2Head: Localized;
    readonly h2Accent: Localized;
    readonly sub: Localized;
    readonly ctaPrimary: { readonly label: Localized; readonly href: Localized };
    readonly ctaSecondary: { readonly label: Localized; readonly href: Localized };
  };
}

const WP_URL_HERO: Localized = {
  ja: "https://tally.so/r/xX0VYv",
  en: "https://tally.so/r/7RJXdR",
};
const WP_URL_PLAN: Localized = {
  ja: "https://tally.so/r/xX0VYv",
  en: "https://tally.so/r/7RJXdR",
};
const DISCOVERY_URL: Localized = {
  ja: "https://clubs.place/f/a21vFEzWwVzMREdDuPIQib92?topic=Lemma%EF%BC%9A%E3%82%A8%E3%83%B3%E3%82%BF%E3%83%BC%E3%83%97%E3%83%A9%E3%82%A4%E3%82%BA%E7%9B%B8%E8%AB%87",
  en: "https://clubs.place/f/oO3hRWnB-YHCztynTKmKLUFY?topic=Lemma%3A%20Contact",
};
const TRUST402_WAITLIST = "https://tally.so/r/kd0bZR";

export const PRICING: PricingContent = {
  meta: {
    title: {
      ja: "Lemma 料金プラン — Trust402 / Civic / Critical / Compliance",
      en: "Lemma Pricing — Trust402 / Civic / Critical / Compliance",
    },
    description: {
      ja: "Civic・Critical・Compliance はお問い合わせベース、Discovery Call から個別に構成。年契約・30 分・無料。",
      en: "Civic, Critical, and Compliance plans are inquiry-based — tailored from a Discovery Call. Annual contract, 30 minutes, free.",
    },
  },

  hero: {
    eyebrow: { ja: "Products & Pricing", en: "Products & Pricing" },
    h1Lines: {
      ja: ["1 つの信頼基盤、", "目的別の 3 つの入口。"],
      en: ["One proof infrastructure,", "three doors by purpose."],
    },
    sub: {
      ja: "エンタープライズ 3 プラン、開発者向け Lemma（認証を内包）、エージェント向け Trust402（Pay / Sell）。",
      en: "Three enterprise plans, Lemma for developers (auth included), and Trust402 for agents (Pay / Sell).",
    },
  },

  enterprise: {
    eyebrow: { ja: "エンタープライズ", en: "Enterprise" },
    h2Head: { ja: "運用・規制・対象で、", en: "Three plans," },
    h2Accent: { ja: "選ぶ 3 プラン。", en: "chosen by need." },
    sub: {
      ja: "それぞれの要件に合わせて、Discovery で個別に構成します。",
      en: "Each plan configured to your requirements via Discovery.",
    },
    bestForLabel: { ja: "Best for", en: "Best for" },
    plans: [
      {
        slug: "civic",
        segment: { ja: "公共・公益サービス", en: "Public · Civic services" },
        name: "Lemma Civic",
        tagline: { ja: "市民・住民向けサービスを提供する組織へ", en: "For organizations serving citizens" },
        bestFor: {
          ja: "自治体・公益事業者・B2B2G の事業者など、市民向けサービスで「資格や条件の確認」を証明付きで行う必要がある組織。",
          en: "For municipalities, utilities, and B2B2G operators that need verifiable attribute checks for citizen-facing services.",
        },
        tiers: [
          { no: "Tier 1", scope: { ja: "1〜3 拠点", en: "1–3 sites" } },
          { no: "Tier 2", scope: { ja: "4〜10 拠点", en: "4–10 sites" } },
          { no: "Tier 3", scope: { ja: "11+ カスタム", en: "11+ custom" } },
        ],
        pricingModel: {
          ja: "小規模自治体向けの位置づけ。年契約ベースで、拠点数・確認の回数・独自テンプレートの登録に応じて Discovery で個別に構成します。拠点数や利用量が増える場合は、上位ティアへのアップグレードで対応。Option Pack は対象外。",
          en: "Positioned for small municipalities. Annual contract, configured per site count, verification volume, and custom schema registration via Discovery. As sites or volume grow, it moves up a tier. Option Packs not applicable.",
        },
        ctaPrimary: { label: { ja: "Discovery Call を予約 →", en: "Book a Discovery Call →" }, href: DISCOVERY_URL },
        ctaSecondary: { label: { ja: "ホワイトペーパー ↗", en: "Whitepaper ↗" }, href: WP_URL_PLAN },
      },
      {
        slug: "critical",
        segment: { ja: "運用基盤・業務継続", en: "Operational systems" },
        name: "Lemma Critical",
        tagline: { ja: "業務継続性が問われる運用に", en: "For business-critical operations" },
        bestFor: {
          ja: "重要インフラ、製造業、大規模事業など、業務継続性と規制遵守が問われる運用システムに AI を組み込む組織。",
          en: "For critical infrastructure, manufacturing, and large enterprises embedding AI into operational systems where business continuity and regulatory compliance matter.",
        },
        tiers: [
          { no: "Tier 1", scope: { ja: "単一施設", en: "Single facility" } },
          { no: "Tier 2", scope: { ja: "2〜10 施設", en: "2–10 facilities" } },
          { no: "Tier 3", scope: { ja: "エンタープライズ", en: "Enterprise" } },
        ],
        pricingModel: {
          ja: "年契約ベース。施設規模・稼働保証（SLA）の要件・証明ロジックの複雑さに応じて、Discovery で個別に構成。Tier 2 以上で Option Pack（Incident Response / Regulatory）を追加可能。",
          en: "Annual contract. Configured per facility scale, SLA needs, and ZK circuit complexity via Discovery. Option Packs (Incident Response / Regulatory) available from Tier 2.",
        },
        ctaPrimary: { label: { ja: "Discovery Call を予約 →", en: "Book a Discovery Call →" }, href: DISCOVERY_URL },
        ctaSecondary: { label: { ja: "ホワイトペーパー ↗", en: "Whitepaper ↗" }, href: WP_URL_PLAN },
      },
      {
        slug: "compliance",
        segment: { ja: "規制対応・データ保護", en: "Compliance · Data protection" },
        name: "Lemma Compliance",
        tagline: { ja: "属性検証・監査証跡が求められる業務へ", en: "For regulated workflows" },
        bestFor: {
          ja: "金融機関・FinTech・規制対象機関など、「資格や条件の確認」と監査証跡が求められる業務で AI を運用する組織。EU AI Act / GDPR / 国内規制への対応も。",
          en: "For banks, FinTechs, and regulated institutions running AI in workflows that demand attribute verification and audit trails — including EU AI Act / GDPR / domestic compliance.",
        },
        tiers: [
          { no: "Tier 1", scope: { ja: "中小 FinTech", en: "SMB FinTech" } },
          { no: "Tier 2", scope: { ja: "地方銀行", en: "Regional bank" } },
          { no: "Tier 3", scope: { ja: "メガバンク", en: "Global bank" } },
        ],
        pricingModel: {
          ja: "年契約ベース。機関規模・利用量に応じて Discovery で構成。Tier 2 以上で Option Pack（Regulatory / Agent Governance）を追加可能。",
          en: "Annual contract. Configured per institution scale and volume via Discovery. Option Packs (Regulatory / Agent Governance) available from Tier 2.",
        },
        ctaPrimary: { label: { ja: "Discovery Call を予約 →", en: "Book a Discovery Call →" }, href: DISCOVERY_URL },
        ctaSecondary: { label: { ja: "ホワイトペーパー ↗", en: "Whitepaper ↗" }, href: WP_URL_PLAN },
      },
    ],
  },

  trust402: {
    eyebrow: { ja: "開発者", en: "Developer" },
    h2Head: { ja: "Trust402", en: "Trust402" },
    h2Accent: { ja: " — x402 / MCP 開発者向け。", en: " — for x402 / MCP developers." },
    sub: {
      ja: "x402 と MCP エコシステム向けのプロダクト。",
      en: "A product for the x402 and MCP ecosystem.",
    },
    name: "Trust402",
    tagline: { ja: "Explorer · Builder · Studio · Pro", en: "Explorer · Builder · Studio · Pro" },
    desc: {
      ja: "AI エージェントのエコシステム向けに、行動・決済・権限を API から証明付きで提供。",
      en: "ZK-attested action / payment / authority at the API layer for the agent-driven ecosystem.",
    },
    status: { ja: "近日公開予定", en: "Launching soon" },
    tiers: [
      {
        name: "Explorer",
        desc: {
          ja: "サンドボックス環境。導入前に、証明付きの属性確認を試せます。テストネット限定。",
          en: "Sandbox access. Evaluate ZK attribute checks before committing. Testnet only.",
        },
        status: { ja: "近日公開", en: "Coming soon" },
      },
      {
        name: "Builder",
        desc: {
          ja: "プロダクションアクセス。x402 と MCP でアプリを出荷する個人開発者向け。標準通話量を含む。",
          en: "Production access. For solo developers shipping on x402 and MCP. Standard call volume included.",
        },
        status: { ja: "近日公開", en: "Coming soon" },
      },
      {
        name: "Studio",
        desc: {
          ja: "チームプラン。複数 API キー、優先サポート、拡張通話量。小規模チーム向け。",
          en: "Team plan. Multiple API keys, priority support, extended volume. For small teams.",
        },
        status: { ja: "近日公開", en: "Coming soon" },
      },
      {
        name: "Pro",
        desc: {
          ja: "高ボリューム本番運用。SLA 保証の専用サポート。エコシステムで規模の段階にあるプロダクト向け。",
          en: "High-volume production. SLA-backed dedicated support. For products scaling on the ecosystem.",
        },
        status: { ja: "近日公開", en: "Coming soon" },
      },
    ],
    ctaPrimary: { label: { ja: "ウェイトリストに登録 →", en: "Join the waitlist →" }, href: { ja: TRUST402_WAITLIST, en: TRUST402_WAITLIST } },
    ctaSecondary: { label: { ja: "製品ページを見る ↗", en: "Product page ↗" }, href: { ja: "/trust402/", en: "/trust402/" } },
    footerNote: {
      ja: "詳細な料金とドキュメントはリリース時に提供されます。",
      en: "Detailed pricing and documentation publish at release.",
    },
  },

  packs: {
    eyebrow: { ja: "Option Packs", en: "Option Packs" },
    h2Head: { ja: "達成したい目的で", en: "Choose by the goal —" },
    h2Accent: { ja: "選ぶ、3 つの拡張。", en: "three extensions." },
    sub: {
      ja: "目的に応じた機能拡張。Critical / Compliance プランの Tier 2 以上で追加可能。",
      en: "Goal-driven extensions. Available from Tier 2 on Critical or Compliance.",
    },
    metaTierLabel: { ja: "対応 Tier", en: "Available on" },
    metaEntryLabel: { ja: "入口", en: "Entry" },
    metaScopeLabel: { ja: "範囲", en: "Scope" },
    items: [
      {
        variant: "a",
        letter: "Pack A",
        name: { ja: "インシデント対応", en: "Incident Response" },
        icon: "shield-alert",
        goalLines: {
          ja: ["インシデントから、", "復旧と証明へ。"],
          en: ["From incident,", "to recovery and proof."],
        },
        desc: {
          ja: 'セキュリティ事案の発生時、改ざんできない来歴の記録から原因究明・復旧・規制報告を行うための運用パック。CISO・内部監査の事後対応プロセスに組み込む。',
          en: "An operational pack for root-cause analysis, recovery, and regulatory reporting from a tamper-evident provenance trail at incident time. Slots into the CISO / internal-audit response process.",
        },
        tier: { ja: "Critical Tier 2 以上", en: "Critical Tier 2+" },
        entryOrScope: { ja: "PoC-A / PoC-B", en: "PoC-A / PoC-B" },
        entryKind: "entry",
      },
      {
        variant: "b",
        letter: "Pack B",
        name: { ja: "規制対応", en: "Regulatory" },
        icon: "doc-stack",
        goalLines: {
          ja: ["規制への適合を、", "証跡として残す。"],
          en: ["Compliance,", "recorded as a proof trail."],
        },
        desc: {
          ja: "EU AI Act・能動的サイバー防御法・国内重要インフラ規制への適合を、技術と書類の両面で支援。NCO 様式での提出書類、適合性証跡の作成までを統合。",
          en: "Supports conformity to EU AI Act, the Active Cyber Defense Act, and domestic critical-infrastructure rules on both the technical and documentation sides — including NCO-format submissions and conformity evidence.",
        },
        tier: { ja: "Critical T3 / Compliance T2 以上", en: "Critical T3 / Compliance T2+" },
        entryOrScope: { ja: "NCO 様式 · EU AI Act", en: "NCO format · EU AI Act" },
        entryKind: "scope",
      },
      {
        variant: "c",
        letter: "Pack C",
        name: { ja: "エージェント・ガバナンス", en: "Agent Governance" },
        icon: "agent-network",
        goalLines: {
          ja: ["AI エージェントを、", "組織で運用可能に。"],
          en: ["AI agents,", "ready for enterprise governance."],
        },
        desc: {
          ja: "AI エージェントが業務代理・自動取引を担う体制への対応パック。Trust402 との連携で、エージェントの権限を独立に検証するしくみを組織のガバナンスに組み込む。経費承認・購買・顧客対応の自動化に。",
          en: "An operational pack for organizations where AI agents handle delegation and automated transactions. With Trust402, an independent verification layer for agent authority slots into enterprise governance — for expense approval, procurement, and customer-facing automation.",
        },
        tier: {
          // 事実修正 2026-08-02: 「Trust402 連携」は決済連携と誤読される（x402 決済
          // ヘッダーは比較表で「—」）。実体は権限の独立検証という技術統合。
          ja: "Compliance T2 以上 / Trust402 でエージェント権限を独立検証",
          en: "Compliance T2+ / independent agent-authority verification via Trust402",
        },
        entryOrScope: { ja: "PoC-C", en: "PoC-C" },
        entryKind: "entry",
      },
    ],
    note: {
      ja: "提供範囲: Pack は Critical / Compliance プランの Tier 2 以上で追加可能。Civic は対象外(公共性維持・価格据置)、各プランの Tier 1 も対象外(軽量版のため)。組み合わせ構成は Discovery セッションで業務要件に応じて設計します。",
      en: "Scope: Option Packs add on from Tier 2 on Critical or Compliance. Civic is out of scope (public-utility pricing preserved); Tier 1 is out of scope on every plan (lightweight tier). Pack combinations get designed against business requirements in the Discovery session.",
    },
  },

  compare: {
    eyebrow: { ja: "機能比較", en: "Feature comparison" },
    h2Head: { ja: "どのプランが", en: "Which plan fits" },
    h2Accent: { ja: "組織に合っているか?", en: "your organization?" },
    sub: {
      ja: "4 プランの標準機能差分。Option Pack は別軸の機能拡張として上記 §Option Packs 参照。",
      en: "Standard feature deltas across the 4 plans. Option Packs are a separate axis — see the §Option Packs section above.",
    },
    featureColLabel: { ja: "機能", en: "Feature" },
    planColLabels: ["Civic", "Critical", "Compliance", "Trust402"],
    rows: [
      {
        feature: { ja: "AES-GCM 暗号化 · docHash / CID", en: "AES-GCM · docHash / CID" },
        civic: { kind: "yes" }, critical: { kind: "yes" }, compliance: { kind: "yes" }, trust402: { kind: "yes" },
      },
      {
        feature: { ja: "ZK 証明 — 標準サーキット", en: "ZK proof — standard circuits" },
        civic: { kind: "yes" }, critical: { kind: "yes" }, compliance: { kind: "yes" }, trust402: { kind: "yes" },
      },
      {
        // 事実修正 2026-08-02: アンカー済み証明は現時点でゼロ。ただし Trust402 Pro の
        // 「チェーンに永続」と矛盾しないよう「—」ではなく SCHEDULED（予定）で揃える。
        feature: { ja: "オンチェーン来歴証明のアンカー", en: "On-chain provenance anchor" },
        civic: { kind: "tier", label: { ja: "SCHEDULED", en: "SCHEDULED" } },
        critical: { kind: "tier", label: { ja: "SCHEDULED", en: "SCHEDULED" } },
        compliance: { kind: "tier", label: { ja: "SCHEDULED", en: "SCHEDULED" } },
        trust402: { kind: "yes" },
      },
      {
        // 事実修正 2026-08-02: 標準機能ではない。実態は共通回路（data-commitment）に
        // 開示選択レイヤを載せるカスタム開発（凡例に定義あり — 商談の工数説明が変わる）。
        feature: { ja: "選択的開示", en: "Selective disclosure" },
        civic: { kind: "no" },
        critical: { kind: "tier", label: { ja: "カスタム開発", en: "Custom build" } },
        compliance: { kind: "tier", label: { ja: "カスタム開発", en: "Custom build" } },
        trust402: { kind: "yes" },
      },
      {
        feature: { ja: "カスタム ZK サーキット開発", en: "Custom ZK circuit development" },
        civic: { kind: "no" }, critical: { kind: "yes" },
        compliance: { kind: "tier", label: { ja: "Tier 2/3", en: "Tier 2/3" } },
        trust402: { kind: "no" },
      },
      {
        feature: { ja: "オンプレミスデプロイメント", en: "On-prem deployment" },
        civic: { kind: "no" },
        critical: { kind: "tier", label: { ja: "Tier 2/3", en: "Tier 2/3" } },
        compliance: { kind: "tier", label: { ja: "Tier 3", en: "Tier 3" } },
        trust402: { kind: "no" },
      },
      {
        feature: { ja: "SLA 保証稼働率", en: "SLA-backed uptime" },
        civic: { kind: "tier", label: { ja: "Tier 2/3", en: "Tier 2/3" } },
        critical: { kind: "yes" }, compliance: { kind: "yes" },
        trust402: { kind: "tier", label: { ja: "Pro", en: "Pro" } },
      },
      {
        feature: { ja: "RAG ポリシーレイヤー統合", en: "RAG policy layer" },
        civic: { kind: "yes" }, critical: { kind: "yes" }, compliance: { kind: "yes" }, trust402: { kind: "yes" },
      },
      {
        feature: { ja: "EU AI Act / ISO 42001 準拠", en: "EU AI Act / ISO 42001 readiness" },
        civic: { kind: "no" },
        critical: { kind: "tier", label: { ja: "Tier 2/3", en: "Tier 2/3" } },
        compliance: { kind: "yes" }, trust402: { kind: "no" },
      },
      {
        feature: { ja: "x402 決済ヘッダー統合", en: "x402 payment header" },
        civic: { kind: "no" }, critical: { kind: "no" }, compliance: { kind: "no" }, trust402: { kind: "yes" },
      },
      {
        feature: { ja: "セルフサインアップ", en: "Self-signup" },
        civic: { kind: "no" }, critical: { kind: "no" }, compliance: { kind: "no" }, trust402: { kind: "yes" },
      },
      {
        feature: { ja: "契約タイプ", en: "Contract type" },
        civic: { kind: "tier", label: { ja: "B2B 年契約", en: "B2B annual" } },
        critical: { kind: "tier", label: { ja: "B2B 年契約", en: "B2B annual" } },
        compliance: { kind: "tier", label: { ja: "B2B 年契約", en: "B2B annual" } },
        trust402: { kind: "tier", label: { ja: "月額 / 年額", en: "Monthly / annual" } },
      },
    ],
  },

  adoption: {
    eyebrow: { ja: "エンタープライズの導入", en: "Enterprise onboarding" },
    h2Head: { ja: "Discovery から、", en: "From Discovery" },
    h2Accent: { ja: "本番運用まで。", en: "to production." },
    sub: {
      ja: "エンタープライズ（Civic / Critical / Compliance）は、業務要件に応じて構成を設計し、PoC を経て本番運用へ。開発者向けの Lemma と Trust402 は Sandbox からのセルフサーブで、この導線とは別です。",
      en: "Enterprise (Civic / Critical / Compliance): configuration designed against business requirements, a PoC, then production. Lemma for developers and Trust402 are self-serve from the Sandbox — a separate path.",
    },
    steps: [
      { no: "Step 1", title: { ja: "Talk to us", en: "Talk to us" }, meta: { ja: "お問い合わせ", en: "Get in touch" } },
      { no: "Step 2", title: { ja: "Discovery", en: "Discovery" }, meta: { ja: "30-60 分のヒアリング", en: "30–60 min intake" } },
      { no: "Step 3", title: { ja: "構成提案", en: "Proposal" }, meta: { ja: "Tier + Pack 設計", en: "Tier + Pack design" } },
      { no: "Step 4", title: { ja: "PoC", en: "PoC" }, meta: { ja: "12 週間で実装・検証", en: "12-week build & validate" } },
      { no: "Step 5", title: { ja: "本番運用", en: "Production" }, meta: { ja: "既存システムと共存", en: "Coexists with existing systems" } },
    ],
  },

  faq: {
    eyebrow: { ja: "FAQ", en: "FAQ" },
    h2Head: { ja: "料金について、", en: "Pricing —" },
    h2Accent: { ja: "よくある質問。", en: "common questions." },
    // Persona filter tabs. `common` is the default active tab; each item below
    // carries an `audience` matching one of these keys, and PricingFAQ.astro
    // shows only the active audience's items (client-side, progressive).
    tabs: [
      { key: "common", label: { ja: "共通", en: "Common" } },
      { key: "enterprise", label: { ja: "エンタープライズ", en: "Enterprise" } },
      { key: "developer", label: { ja: "開発者", en: "Developer" } },
      { key: "agent", label: { ja: "エージェント", en: "Agent" } },
    ],
    items: [
      // — 共通（全プラン） —
      {
        audience: "common",
        q: { ja: "なぜエンタープライズは個別見積なのですか?", en: "Why is enterprise custom-quoted?" },
        a: {
          ja: "エンタープライズ料金は、ティア・拠点数・稼働保証（SLA）・証明ロジックの複雑さによって変わります。文脈のない数字は誤解を招くため、実際のユースケースに応じて設計します。（Lemma と Trust402 の単価は、本ページに公開しています。）",
          en: "Enterprise pricing varies with tier, site count, SLA, and the complexity of the proof logic. Numbers without context mislead, so we design against your actual use case. (Lemma and Trust402 rates are published on this page.)",
        },
      },
      {
        audience: "common",
        q: { ja: "どのプランが組織に合っていますか?", en: "Which plan fits my organization?" },
        a: {
          ja: "市民・住民向けサービスや公益事業 → Civic。業務継続性・運用基盤への AI 組み込み → Critical。属性検証・監査証跡・規制対応 → Compliance。生の API で証明を発行 → Lemma。x402 上でのエージェント決済・出品 → Trust402。判別は Discovery セッションで一緒に整理します。",
          en: "Citizen-facing services and utilities → Civic. AI embedded in operational systems with business-continuity demands → Critical. Attribute verification, audit trails, regulated workflows → Compliance. Issuing proofs from the raw API → Lemma. Agent payments and listings over x402 → Trust402. We sort it out together in a Discovery session.",
        },
      },
      {
        audience: "common",
        q: { ja: "無料トライアルはありますか?", en: "Is there a free trial?" },
        a: {
          ja: "Trust402 と Lemma には、testnet の Sandbox（Explorer）があります。エンタープライズの評価は、範囲を区切った PoC（実証）で対応します。",
          en: "Trust402 and Lemma both have a testnet Sandbox (Explorer). Enterprise evaluation runs via a scoped PoC.",
        },
      },
      // — エンタープライズ（Civic / Critical / Compliance） —
      {
        audience: "enterprise",
        q: { ja: "料金はどのように設定されていますか?", en: "How is pricing set?" },
        a: {
          ja: "エンタープライズプランは年契約ベース。月額基本料金 + 確認の回数 + 任意の独自テンプレート登録、必要に応じて Option Pack の追加で構成されます。Discovery で Lemma 側が Tier + Pack 構成を提案します。",
          en: "Enterprise plans are annual contracts: monthly base + verification volume + optional custom-schema registration, plus Option Packs when relevant. Discovery returns a Tier + Pack proposal from Lemma.",
        },
      },
      {
        audience: "enterprise",
        q: { ja: "Option Pack はどのように選びますか?", en: "How do Option Packs get selected?" },
        a: {
          ja: "Pack の単品販売はありません。Critical / Compliance プランの Tier 2 以上で追加できます。Discovery で業務要件をうかがい、Lemma 側から Tier + Pack 構成をご提案します。Civic と各プランの Tier 1 は Pack の対象外です。",
          en: "Option Packs aren't sold standalone — they can be added on Critical / Compliance Tier 2 and above. We intake your business requirements in Discovery and propose a Tier + Pack configuration. Civic and Tier 1 on every plan are out of scope.",
        },
      },
      {
        audience: "enterprise",
        q: {
          ja: "自社の CRM や業務システムと連携できますか? 現場向けの画面は作ってもらえますか?",
          en: "Can you integrate with our CRM or business systems? Can you build front-line screens?",
        },
        a: {
          ja: "はい。Lemma は API での連携を基本とし、お使いのシステムを置き換えません。現場向けの画面が必要な場合は、統合開発として個別にお見積りします。",
          en: "Yes. Lemma integrates via API and doesn't replace the systems you use. When you need front-line screens, we quote them individually as integrated development.",
        },
      },
      {
        audience: "enterprise",
        q: { ja: "低いティアから始めてアップグレードできますか?", en: "Can we start at a lower tier and upgrade?" },
        a: {
          ja: "はい。すべてのエンタープライズティアはデプロイメントの成長に合わせて上方移行できるように設計されています。",
          en: "Yes. Every enterprise tier is designed to move up as the deployment grows.",
        },
      },
      // — 開発者（Lemma） —
      {
        audience: "developer",
        q: { ja: "Lemma の API はいつ使えますか? いくらですか?", en: "When can I use Lemma's API, and how much?" },
        a: {
          // 単価非公開 (2026-08-03): 課金の受け取り手段が未設計のため、数字は出さない
          ja: "単価と課金は準備中のため、現在は公開していません。検証は常に無料で、testnet の Sandbox では発行も無料で試せます。課金の提供が整い次第、料金ページで公開します。",
          en: "Rates and billing are not public yet — payment collection is still being built. Verification is always free, and you can issue proofs free on the testnet Sandbox. Rates will be published on the pricing page once billing is ready.",
        },
      },
      // — エージェント（Trust402） —
      {
        audience: "agent",
        q: { ja: "Trust402 はいつ使えますか?", en: "When can I use Trust402?" },
        a: {
          ja: "Trust402 の4プラン（Explorer / Builder / Pro / Institutional ID）は、Trust402 の製品ページに掲載しています。Explorer の Sandbox で無料でお試しいただけます。",
          en: "The four Trust402 plans (Explorer / Builder / Pro / Institutional ID) are listed on the Trust402 product pages. You can try it free on the Explorer Sandbox.",
        },
      },
      {
        audience: "agent",
        q: { ja: "Pay と Sell の違いは? 発行枠は共有ですか?", en: "How do Pay and Sell differ? Is the issuance allowance shared?" },
        a: {
          ja: "Pay は AI エージェントの支払い、Sell は成果の出品です。どちらも 1 つの発行枠でまかなえ、プランを分ける必要はありません。検証は常に無料、販売手数料は 0%（売上はすべて手元に残ります）。",
          en: "Pay is the AI agent's payment; Sell is listing what it produces. Both draw on a single issuance allowance — no need to split plans. Verification is always free and the sales commission is 0% (you keep 100%).",
        },
      },
      {
        audience: "agent",
        q: { ja: "決済はどの通貨で、手数料はかかりますか?", en: "What currency is settlement in, and are there fees?" },
        a: {
          ja: "証明の発行ごとに x402 で USDC を都度決済します（従量・最低額なし）。検証は無料で、Lemma は売上に触れません（手数料 0%）。まず試すなら Explorer ティアが testnet で無制限・無料です。",
          en: "Each proof issuance settles per-use in USDC over x402 (metered, no minimum). Verification is free and Lemma never touches your revenue (0% commission). To try it first, the Explorer tier is unlimited and free on testnet.",
        },
      },
    ],
  },

  visionClose: {
    eyebrow: { ja: "パートナープログラム", en: "Partner Program" },
    h2Head: { ja: "AI は変わっても、", en: "Models change." },
    h2Accent: { ja: "証明は残る。", en: "Proofs remain." },
    sub: {
      ja: "業界と規模に合った構成を、Discovery Call で 1 営業日以内にご提案します。",
      en: "We return a configuration matched to your industry and scale within one business day of the Discovery Call.",
    },
    ctaPrimary: { label: { ja: "Discovery Call を予約 →", en: "Book a Discovery Call →" }, href: DISCOVERY_URL },
    ctaSecondary: { label: { ja: "ホワイトペーパー DL ↗", en: "Whitepaper ↗" }, href: WP_URL_HERO },
  },
};
