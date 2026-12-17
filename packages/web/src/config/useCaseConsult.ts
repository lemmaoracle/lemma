/**
 * 業務の例のページから開く、CLUBS の相談フォームの行き先。
 *
 * フォームの側で「URL から受け取る名前」に topic・kind・theme を足し、kind を
 * 「ご相談の種類」、theme を「関心のあるテーマ」の答えに入れる設定にすると、選ばれた状態で
 * 開く。設定が無い名前は、フォームが読み飛ばす。kind・theme の文字は、フォームの選択肢と
 * 一字一句そろえる（違うと、何も選ばれないだけで、送ることはできる）。
 */
import type { Locale } from "../i18n/translations";
import { getUseCaseKind } from "./useCaseSteps";

const FORM: Readonly<Record<Locale, string>> = {
  ja: "https://clubs.place/f/a21vFEzWwVzMREdDuPIQib92",
  en: "https://clubs.place/f/oO3hRWnB-YHCztynTKmKLUFY",
};
const PRODUCT: Readonly<Record<Locale, string>> = {
  ja: "製品・サービスについて",
  en: "Products and services",
};

type Theme = "defense" | "records" | "dataless" | "payments";
const THEME: Readonly<Record<Theme, Readonly<Record<Locale, string>>>> = {
  defense: { ja: "情報漏えい・なりすまし対策", en: "Data-leak & impersonation defense" },
  records: { ja: "社内データ・記録の証明", en: "Proof for internal data & records" },
  dataless: { ja: "持たないデータ基盤の設計", en: "Infrastructure that holds no data" },
  payments: { ja: "エージェント決済", en: "Agentic payments" },
};
const BY_KIND = { record: "records", data: "records", check: "dataless", authority: "payments" } as const;
const BY_SLUG: Readonly<Record<string, Theme | undefined>> = {
  "financial-data-exfiltration": "defense",
  "prompt-injection-detection": "defense",
  "multi-agent-workflows": "records",
};

export function getUseCaseConsultUrl(slug: string, title: string, locale: Locale): string {
  const theme = BY_SLUG[slug] ?? BY_KIND[getUseCaseKind(slug)];
  const q = new URLSearchParams({
    topic: `${locale === "ja" ? "Lemma：" : "Lemma: "}${title}`,
    kind: PRODUCT[locale],
    theme: THEME[theme][locale],
  });
  return `${FORM[locale]}?${q}`;
}
