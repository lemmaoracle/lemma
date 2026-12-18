/**
 * ドキュメント（/docs/・/ja/docs/）の目次。入口のページと、実装の手引きの各ページで同じものを使う。
 *
 * - 並べるのは、いま実在するページだけ（リンク切れを作らない）。
 * - ordered: true の章は、順に読む・順に進める章。項目に番号を付ける。
 * - 「考え方」の6本は、初期からある考え方の説明の記事（posts リポジトリ）の本文を、<base>/docs/guides/<slug>/ に出したもの。
 *   API の呼び方の正は、入口のページ（Lemma とは）・3つの使い方（<base>/docs/usage/）・API リファレンス（<base>/docs/api/）。
 * - 「組み合わせて作る」（<base>/docs/combine/）は、5つの証明を組み合わせた例と、組み合わせを試す小さな道具。
 *   label は記事の題名のまま、nav は左の目次に出す短い呼び名、sub は一覧に添える1行。
 *   英語は en に同じ形で持つ（label は英語の記事の題名のまま）。
 * - 「しくみを深く」の2本は <base>/docs/how-it-works/ の #flow・#core-crypto（もとは /guides/ にあった節）。
 * - ユースケースの6本は、サイトのページへ ?from=docs を付けて送る。ユースケースのページは、これがあるときだけ
 *   「ドキュメントに戻る」を出す（UseCaseV48Template）。
 */
import type { Locale } from "../i18n/translations";
import { DASHBOARD_URL } from "./cta";

export interface DocsGuideText {
  readonly nav: string;
  readonly label: string;
  readonly sub: string;
}

export interface DocsGuide extends DocsGuideText {
  readonly slug: string;
  readonly en: DocsGuideText;
}

export const DOCS_GUIDES: ReadonlyArray<DocsGuide> = [
  {
    slug: "define-your-domain-as-a-schema",
    nav: "スキーマを定義する",
    label: "ドメインをスキーマとして定義する",
    sub: "項目の型と、正規化のしかたを決める",
    en: { nav: "Define a schema", label: "Define Your Domain as a Schema", sub: "Decide field types and how to normalize them" },
  },
  {
    slug: "encrypt-everything-expose-nothing",
    nav: "暗号化して登録する",
    label: "すべてを暗号化し、何も露出しない",
    sub: "原本を手元で暗号化してから登録する",
    en: { nav: "Encrypt and register", label: "Encrypt Everything, Expose Nothing", sub: "Encrypt the original locally, then register it" },
  },
  {
    slug: "prove-facts-with-zero-knowledge",
    nav: "事実を証明する",
    label: "ゼロ知識で事実を証明する",
    sub: "業務のルールを、証明できる事実にする",
    en: { nav: "Prove facts", label: "Prove Facts with Zero Knowledge", sub: "Turn business rules into facts you can prove" },
  },
  {
    slug: "disclose-only-what-ai-needs",
    nav: "必要なものだけ開示する",
    label: "AI に必要なものだけを開示する",
    sub: "必要な項目だけを、証明つきで渡す",
    en: { nav: "Disclose only what's needed", label: "Disclose Only What AI Needs", sub: "Hand over only the fields needed, with proof" },
  },
  {
    slug: "query-verified-attributes",
    nav: "属性をクエリする",
    label: "検証済み属性をクエリする",
    sub: "検証済みの属性を、条件で取り出す",
    en: { nav: "Query attributes", label: "Query Verified Attributes", sub: "Retrieve verified attributes by condition" },
  },
  {
    slug: "provenance-that-never-disappears",
    nav: "来歴を残す",
    label: "消えることのない来歴",
    sub: "来歴を、ブロックチェーンに残す",
    en: { nav: "Keep provenance", label: "Provenance That Never Disappears", sub: "Record provenance on the blockchain" },
  },
];

/** その言語で出す、考え方の1本の呼び名（ja は元の欄、en は en の欄）。 */
export const docsGuideText = (g: DocsGuide, locale: Locale): DocsGuideText => (locale === "ja" ? g : g.en);

/** 「5分で試す」の記事（ドキュメントの /docs/quickstart/ に出す）。 */
export const DOCS_QUICKSTART_SLUG = "dashboard-quickstart";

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

const JA = {
  start: "はじめに",
  intro: "Lemma とは",
  quickstart: "5分で試す",
  usage: "3つの使い方",
  api: "API リファレンス",
  guides: "考え方（6つの段）",
  deep: "しくみを深く",
  flow: "発行・開示・検証の流れ",
  core: "3つの中核の技術",
  uc: "ユースケース",
  uc1: "なりすまし対策",
  uc2: "持たないデータ基盤",
  uc3: "AI エージェントの権限",
  uc4: "本人・年齢・資格の確認",
  uc5: "公式発信の発信元の確認",
  uc6: "記録・書類の証明",
  uc7: "組み合わせて作る",
  read: "仕様・読みもの",
  specs: "Lemma 仕様",
  glossary: "用語集",
  compare: "ほかの方法との違い",
  try: "試す・確かめる",
  verify: "検証センター",
  dashboard: "Lemma Dashboard",
};

/* ユースケースの英語名は config/usecases-v48/meta.en.json の name に合わせる。 */
const EN: typeof JA = {
  start: "Getting started",
  intro: "What is Lemma",
  quickstart: "Try it in 5 minutes",
  usage: "Three ways to use it",
  api: "API reference",
  guides: "Concepts (six steps)",
  deep: "How it works, in depth",
  flow: "Issue, disclose, verify",
  core: "Three core technologies",
  uc: "Use cases",
  uc1: "Impersonation protection",
  uc2: "Privacy-preserving verification",
  uc3: "AI agent authorization",
  uc4: "Identity, age and credential checks",
  uc5: "Verifiable official announcements",
  uc6: "Verifiable records and documents",
  uc7: "Build your own combination",
  read: "Specs and reading",
  specs: "Lemma Specs",
  glossary: "Glossary",
  compare: "How it compares",
  try: "Try and verify",
  verify: "Verification Center",
  dashboard: "Lemma Dashboard",
};

export const docsNav = (base: string, locale: Locale = "ja"): ReadonlyArray<DocsNavGroup> => {
  const L = locale === "ja" ? JA : EN;
  return [
    {
      label: L.start,
      ordered: true,
      items: [
        { key: "intro", label: L.intro, href: `${base}/docs/` },
        { key: "quickstart", label: L.quickstart, href: `${base}/docs/quickstart/` },
        { key: "usage", label: L.usage, href: `${base}/docs/usage/` },
        { key: "api", label: L.api, href: `${base}/docs/api/` },
      ],
    },
    {
      label: L.guides,
      ordered: true,
      items: DOCS_GUIDES.map((g) => ({ key: g.slug, label: docsGuideText(g, locale).nav, href: docsGuidePath(base, g.slug) })),
    },
    {
      label: L.deep,
      items: [
        { key: "flow", label: L.flow, href: `${base}/docs/how-it-works/#flow` },
        { key: "core", label: L.core, href: `${base}/docs/how-it-works/#core-crypto` },
      ],
    },
    {
      label: L.uc,
      items: [
        { key: "uc1", label: L.uc1, href: `${base}/solutions/impersonation/?from=docs` },
        { key: "uc2", label: L.uc2, href: `${base}/solutions/dataless/?from=docs` },
        { key: "uc3", label: L.uc3, href: `${base}/solutions/agent-authority/?from=docs` },
        { key: "uc4", label: L.uc4, href: `${base}/solutions/attribute-check/?from=docs` },
        { key: "uc5", label: L.uc5, href: `${base}/solutions/origin-check/?from=docs` },
        { key: "uc6", label: L.uc6, href: `${base}/solutions/record-proof/?from=docs` },
        { key: "combine", label: L.uc7, href: `${base}/docs/combine/` },
      ],
    },
    {
      label: L.read,
      items: [
        { key: "specs", label: L.specs, href: `${base}/blog/lemma-oracle-specs/` },
        { key: "glossary", label: L.glossary, href: `${base}/glossary/` },
        { key: "compare", label: L.compare, href: `${base}/compare/` },
      ],
    },
    {
      label: L.try,
      items: [
        { key: "verify", label: L.verify, href: `${base}/verify/` },
        { key: "dashboard", label: L.dashboard, href: DASHBOARD_URL, ext: true },
        { key: "github", label: "GitHub", href: "https://github.com/lemmaoracle", ext: true },
      ],
    },
  ];
};
