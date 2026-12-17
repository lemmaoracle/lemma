/**
 * Brief の号から、当たるユースケースのページへ（本人 2026-12-17「Critical Brief の号から
 * 業務の例へつなぐ」）。社名や事件名で検索して来た人が、同じ手口への備えのページへ
 * 1回で行けるようにする。
 *
 * 手口の分類（primary_category）1つでは決めない。属性の確認をすり抜ける分類に振込先の
 * 書き換え（なりすまし）が多く入り、データの出どころの分類には誤送付や漏えいが混ざるため。
 * 操作（operations）と、止めるべきだった所（gate）を組み合わせて、行き先がはっきり
 * 決まる号だけに付ける（2026-12-17 時点で 48 本）。当たらない号には何も出さない。
 *   - 送金・振込先の変更（operations に payment-change）→ なりすまし対策
 *   - AI エージェントの分類 ＋ gate がエージェントの操作 → AI エージェントの権限
 *   - 属性の確認をすり抜ける分類 ＋ gate が本人確認 → 本人・年齢・資格の確認
 * 記録・書類の証明は、はっきり決まる組み合わせが無いので付けない。
 */
import type { Locale } from "../i18n/translations";

export type UseCaseSlug = "impersonation" | "attribute-check" | "agent-authority";

export interface BriefUseCaseInput {
  primary_category?: string;
  gate?: string;
  operations?: readonly string[];
}

const AGENT_CATEGORIES = ["agent-infrastructure", "agent-runaway", "agent-payment-abuse"];

export function useCaseSlugOf(d: BriefUseCaseInput): UseCaseSlug | null {
  if (d.operations?.includes("payment-change")) return "impersonation";
  if (d.gate === "agent-operation" && AGENT_CATEGORIES.includes(d.primary_category ?? "")) {
    return "agent-authority";
  }
  if (d.gate === "identity" && d.primary_category === "attribute-proof-bypass") {
    return "attribute-check";
  }
  return null;
}

/** 名前はユースケースのページの見出し（サイトのナビと同じ）。 */
const LABEL: Record<UseCaseSlug, Record<Locale, string>> = {
  impersonation: { ja: "なりすまし対策", en: "Impersonation protection" },
  "attribute-check": { ja: "本人・年齢・資格の確認", en: "Identity, age and credential checks" },
  "agent-authority": { ja: "AI エージェントの権限", en: "AI agent authorization" },
};

export interface BriefUseCase {
  slug: UseCaseSlug;
  label: string;
  href: string;
}

export function briefUseCase(d: BriefUseCaseInput, locale: Locale): BriefUseCase | null {
  const slug = useCaseSlugOf(d);
  if (!slug) return null;
  return {
    slug,
    label: LABEL[slug][locale],
    href: `${locale === "ja" ? "/ja" : ""}/solutions/${slug}/`,
  };
}
