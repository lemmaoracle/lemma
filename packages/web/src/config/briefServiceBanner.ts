/**
 * Brief 記事末の「対応サービス」バナー（広告枠）。
 *
 * Brief の本文は分析であってセールスではない。製品への導線は本文の外に、
 * ニュースサイトの広告枠と同じ作法で置く: 本文と配布注記の後、引用パネルの
 * 前に1枚だけ。隅に小さく「PR」。絵は事案を図にしない（抽象の地だけ）。
 *
 * 出し分けは **Brief ごとの許可リスト**（BANNER_BY_SLUG）。カテゴリから自動で
 * 決めると事案と商品がずれる（旧 briefAttackCta の Brief→攻撃 LP 導線は
 * 90日でクリック0だった）。
 *
 * 主役は Proof Gate（2026-12-09 本人：Proof Gate は CLUBS で公開済み。旧「Lemma Cyber の
 * 早期アクセス」と「導入前の点検（攻撃シミュレーション）」はやめた——点検は Proof Gate の
 * 判断 #12 で未決）。行き先は Lemma のソリューションページ「なりすまし対策」。そこから
 * API で組み込むか、画面から使う（CLUBS のオプション Proof Gate）かを選んでもらう。
 * `ref`／utm_content で「どの Brief のバナーか」を分ける: brief_banner_<NNN>。
 * 計測: 表示（50% 見えたら1回）を `brief_service_banner_view`、クリックを
 * `brief_service_banner_click`（cta_label で early/review）で GA4 へ。
 */
import type { Locale } from "../i18n/translations";
import { DISCOVERY_CALL_URL } from "./cta";

export type ServiceBannerKey = "proof-gate";

interface ReviewCopy {
  readonly title: string;
  readonly steps: readonly { readonly t: string; readonly d: string }[];
  readonly link: string;
}

interface BannerCopy {
  readonly eyebrow: string;
  readonly head: string;
  readonly body: string;
  readonly button: string;
  readonly prLabel: string;
  /** 導入前の点検（JA のみ）。無ければ出さない。 */
  readonly review?: ReviewCopy;
}

const COPY: Readonly<Record<ServiceBannerKey, Readonly<Record<Locale, BannerCopy>>>> = {
  "proof-gate": {
    ja: {
      eyebrow: "PROOF GATE · なりすまし対策",
      head: "後戻りできない操作を、\n確定の前に確かめる。",
      body: "振込先や権限の変更など、後戻りできない操作の前に、その依頼が登録された本人から、任された範囲で出たものかを証明で確かめます。証明の無い依頼は、実行の直前で止まります。",
      button: "なりすまし対策を見る →",
      prLabel: "PR",
    },
    en: {
      eyebrow: "PROOF GATE · IMPERSONATION",
      head: "Check irreversible actions\nbefore they go through.",
      body: "Before a payout or permission change takes effect, Proof Gate checks with a proof that the request came from the registered person, within what they were allowed. Requests without a proof stop right before they run.",
      button: "See how it works →",
      prLabel: "PR",
    },
  },
};

/** 許可リスト。slug → バナー。ここに無い Brief には出さない。 */
const BANNER_BY_SLUG: Readonly<Partial<Record<string, ServiceBannerKey>>> = {
  "032-booking-payout-account-tampering": "proof-gate",
};

export interface ServiceBanner extends BannerCopy {
  readonly key: ServiceBannerKey;
  readonly href: string;
  readonly reviewHref?: string;
}

/** ソリューションページ「なりすまし対策」（JA は /ja/solutions/impersonation/）。 */
const IMPERSONATION_PATH: Readonly<Record<Locale, string>> = {
  ja: "/ja/solutions/impersonation/",
  en: "/solutions/impersonation/",
};

function solutionUrl(locale: Locale, ref: string, source: string, content?: string): string {
  const params = new URLSearchParams({
    ref,
    utm_source: source,
    utm_medium: "cta",
    utm_campaign: "brief_to_proof_gate",
    ...(content ? { utm_content: content } : {}),
  });
  return `${IMPERSONATION_PATH[locale]}?${params}`;
}

export function serviceBannerFor(
  slug: string,
  briefNoPad: string,
  locale: Locale,
): ServiceBanner | null {
  const key = BANNER_BY_SLUG[slug];
  if (!key) return null;
  const copy = COPY[key][locale];
  return {
    key,
    ...copy,
    href: solutionUrl(locale, `brief_banner_${briefNoPad}`, "brief_banner", briefNoPad),
    reviewHref: undefined,
  };
}

/**
 * Brief 一覧の帯（2026-10-17）。JA は点検チェックの相談、EN は Proof Gate
 * （2026-12-09：旧 Cyber の早期アクセスをやめ、なりすまし対策のページへ）。
 */
export interface IndexBanner {
  readonly label: string;
  readonly head: string;
  readonly body: string;
  readonly button: string;
  readonly href: string;
}

export function indexBannerFor(locale: Locale): IndexBanner {
  const params = new URLSearchParams({
    plan: "cyber",
    ref: "brief_index_review",
    utm_source: "brief_index",
    utm_medium: "cta",
    utm_campaign: "brief_to_cyber_review",
  });
  const href =
    locale === "ja"
      ? `${DISCOVERY_CALL_URL[locale]}?${params}`
      : solutionUrl(locale, "brief_index", "brief_index");
  return locale === "ja"
    ? {
        label: "点検チェックの相談",
        head: "チェックで見つかった抜けを、一緒に整理する",
        body: "点検チェックリストの結果をもとに、止めたい操作と、その前に照合することを、一緒に整理します。",
        button: "点検チェックを相談する →",
        href,
      }
    : {
        label: "Proof Gate · impersonation",
        head: "Check irreversible actions before they go through",
        body: "Before a payout or permission change takes effect, Proof Gate checks with a proof that the request came from the registered person, within what they were allowed.",
        button: "See how it works →",
        href,
      };
}
