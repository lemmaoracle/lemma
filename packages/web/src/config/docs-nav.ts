/**
 * ドキュメント（/ja/docs/）の目次。入口のページと、実装の手引きの各ページで同じものを使う。
 *
 * - 並べるのは、いま実在するページだけ（リンク切れを作らない）。
 * - ordered: true の章は、順に読む・順に進める章。項目に番号を付ける。
 * - 「考え方」の6本は、初期からある考え方の説明の記事（posts リポジトリ）の本文を、/ja/docs/guides/<slug>/ に出したもの。
 *   API の呼び方の正は、入口のページ（Lemma とは）と、これから足すリファレンス。
 *   label は記事の題名のまま、nav は左の目次に出す短い呼び名、sub は一覧に添える1行。
 */
import { DASHBOARD_URL } from "./cta";

export interface DocsGuide {
  readonly slug: string;
  readonly nav: string;
  readonly label: string;
  readonly sub: string;
}

export const DOCS_GUIDES: ReadonlyArray<DocsGuide> = [
  { slug: "define-your-domain-as-a-schema", nav: "スキーマを定義する", label: "ドメインをスキーマとして定義する", sub: "項目の型と、正規化のしかたを決める" },
  { slug: "encrypt-everything-expose-nothing", nav: "暗号化して登録する", label: "すべてを暗号化し、何も露出しない", sub: "原本を手元で暗号化してから登録する" },
  { slug: "prove-facts-with-zero-knowledge", nav: "事実を証明する", label: "ゼロ知識で事実を証明する", sub: "業務のルールを、証明できる事実にする" },
  { slug: "disclose-only-what-ai-needs", nav: "必要なものだけ開示する", label: "AI に必要なものだけを開示する", sub: "必要な項目だけを、証明つきで渡す" },
  { slug: "query-verified-attributes", nav: "属性をクエリする", label: "検証済み属性をクエリする", sub: "検証済みの属性を、条件で取り出す" },
  { slug: "provenance-that-never-disappears", nav: "来歴を残す", label: "消えることのない来歴", sub: "来歴を、ブロックチェーンに残す" },
];

export const docsGuidePath = (base: string, slug: string): string => `${base}/docs/guides/${slug}/`;

export interface DocsNavItem {
  readonly key: string;
  readonly label: string;
  readonly href: string;
  readonly ext?: boolean;
}
export interface DocsNavGroup {
  readonly label: string;
  readonly ordered?: boolean;
  readonly items: ReadonlyArray<DocsNavItem>;
}

export const docsNav = (base: string): ReadonlyArray<DocsNavGroup> => [
  {
    label: "はじめに",
    ordered: true,
    items: [
      { key: "intro", label: "Lemma とは", href: `${base}/docs/` },
      { key: "quickstart", label: "5分で試す", href: `${base}/blog/dashboard-quickstart/` },
    ],
  },
  {
    label: "考え方（6つの段）",
    ordered: true,
    items: DOCS_GUIDES.map((g) => ({ key: g.slug, label: g.nav, href: docsGuidePath(base, g.slug) })),
  },
  {
    label: "しくみを深く",
    items: [
      { key: "flow", label: "発行・開示・検証の流れ", href: `${base}/guides/` },
      { key: "core", label: "3つの中核の技術", href: `${base}/guides/#core-crypto` },
    ],
  },
  {
    label: "ユースケース",
    items: [
      { key: "uc1", label: "なりすまし対策", href: `${base}/solutions/impersonation/` },
      { key: "uc2", label: "持たないデータ基盤", href: `${base}/solutions/dataless/` },
      { key: "uc3", label: "AI エージェントの権限", href: `${base}/solutions/agent-authority/` },
      { key: "uc4", label: "本人・年齢・資格の確認", href: `${base}/solutions/attribute-check/` },
      { key: "uc5", label: "公式発信の発信元の確認", href: `${base}/solutions/origin-check/` },
      { key: "uc6", label: "記録・書類の証明", href: `${base}/solutions/record-proof/` },
    ],
  },
  {
    label: "仕様・読みもの",
    items: [
      { key: "specs", label: "Lemma 仕様", href: `${base}/blog/lemma-oracle-specs/` },
      { key: "glossary", label: "用語集", href: `${base}/glossary/` },
      { key: "compare", label: "ほかの方法との違い", href: `${base}/compare/` },
    ],
  },
  {
    label: "試す・確かめる",
    items: [
      { key: "verify", label: "検証センター", href: `${base}/verify/` },
      { key: "dashboard", label: "ダッシュボード", href: DASHBOARD_URL, ext: true },
      { key: "github", label: "GitHub", href: "https://github.com/lemmaoracle", ext: true },
    ],
  },
];
