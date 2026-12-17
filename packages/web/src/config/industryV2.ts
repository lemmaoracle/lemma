/**
 * 業界ページの新しい形（templates/IndustryDetailV2.astro）の中身。
 * 並び：頭 → 使える場面（いまできること／ご相談）→ 使い方 → 示せること・示さないこと → 起きたこと → 結び。
 * 証明で言えることだけを書く。まだ形の無いものは asks に置き、できるとは書かない。
 */
import type { Locale } from "../i18n/translations";
import type { ConsultTheme } from "./useCaseConsult";

interface Scene {
  readonly t: string;
  readonly d: string;
}
export interface IndustryV2Copy {
  readonly name: string;
  readonly h1: string;
  readonly lead: string;
  readonly eye: {
    readonly ok: Scene;
    readonly okPrint: string;
    readonly ng: Scene;
    readonly ngPrint: string;
  };
  readonly now: ReadonlyArray<Scene & { readonly href: string }>;
  readonly asks: ReadonlyArray<Scene & { readonly topic: string }>;
  readonly stepsHeading: string;
  readonly steps: ReadonlyArray<Scene>;
  readonly shows: ReadonlyArray<string>;
  readonly not: ReadonlyArray<string>;
  readonly cases: ReadonlyArray<{ readonly t: string; readonly href: string }>;
}
export interface IndustryV2 {
  readonly slug: string;
  readonly theme: ConsultTheme;
  readonly askTheme: ConsultTheme;
  readonly copy: Readonly<Record<Locale, IndustryV2Copy>>;
}

export const MEDIA: IndustryV2 = {
  slug: "media",
  theme: "defense",
  askTheme: "dataless",
  copy: {
    ja: {
      name: "メディア・コンテンツ",
      h1: "記事も写真も、改ざんされていないと示せる。",
      lead: "記事や写真を公開するときに、証明を登録します。そのあと1文字でも書き換えられていれば、読者や取引先が自分で確かめて気づけます。記事の本文や写真は Lemma に送りません。",
      eye: {
        ok: { t: "公式サイトの記事", d: "改ざんされていません" },
        okPrint: "0x8c1f…",
        ng: { t: "出回っている記事", d: "書き換えられています" },
        ngPrint: "0x41d2…",
      },
      now: [
        { t: "記事・写真・お知らせ", d: "改ざんされていないかを、読者や取引先が確かめる。", href: "/solutions/origin-check/" },
        { t: "取材や訂正の記録", d: "いつの記録で、あとから書き換えていないことを示す。", href: "/solutions/record-proof/" },
      ],
      asks: [
        { t: "情報源や発信者の保護", d: "誰かは明かさずに、条件を満たすことだけを示す。", topic: "情報源・発信者の保護" },
        { t: "広告の審査", d: "審査の中身は渡さずに、審査を通ったことだけを示す。", topic: "広告の審査結果の証明" },
      ],
      stepsHeading: "公開するときに登録し、読者や取引先が確かめる。",
      steps: [
        { t: "公開するときに、登録する", d: "いまの入稿や公開の流れから、記事や写真の指紋を登録します。" },
        { t: "いつもどおり、届ける", d: "記事の出し方は変わりません。確かめるためのリンクを添えられます。" },
        { t: "読者や取引先が、確かめる", d: "読んでいる記事や届いた写真が、登録したものと同じかを見ます。無料で、アカウントも要りません。" },
      ],
      shows: ["登録した発行元が出したものであること", "登録した日時", "登録のあと、改ざんされていないこと"],
      not: ["書かれた内容が事実かどうか", "登録する前に写真が加工されていないか、AI で作られたものか", "縮小や変換をした画像（別のファイルとして扱います）"],
      cases: [
        { t: "肖像・声の無断利用が4万件超。削除しても、同じ人物のモデルが再投稿された", href: "/critical/briefs/105-japro-likeness-voice-ai-provenance/" },
        { t: "偽の著名人の動画が、2億回見られた", href: "/critical/briefs/053-youtube-deepfake-likeness-provenance/" },
        { t: "AI 画像の透かし SynthID が、統計的に剥がされた", href: "/critical/briefs/011-synthid-watermark-reverse-engineering/" },
      ],
    },
    en: {
      name: "Media & content",
      h1: "Show that your articles and photos have not been altered.",
      lead: "Register a proof when you publish an article or photo. If even one character is changed afterward, readers and partners can find out by checking for themselves. The text and photos are not sent to Lemma.",
      eye: {
        ok: { t: "Article on the official site", d: "Not altered" },
        okPrint: "0x8c1f…",
        ng: { t: "Article being passed around", d: "Altered" },
        ngPrint: "0x41d2…",
      },
      now: [
        { t: "Articles, photos and notices", d: "Readers and partners check that their copy has not been altered.", href: "/solutions/origin-check/" },
        { t: "Reporting and correction records", d: "Show when a record was registered, and that it has not been rewritten since.", href: "/solutions/record-proof/" },
      ],
      asks: [
        { t: "Protecting sources and publishers", d: "Show only that the conditions are met, without revealing who they are.", topic: "Protecting sources and publishers" },
        { t: "Ad review", d: "Show only that an ad passed review, without handing over the review itself.", topic: "Proof of ad review results" },
      ],
      stepsHeading: "Register when you publish. Readers and partners check.",
      steps: [
        { t: "Register when you publish", d: "Your current publishing flow registers the fingerprint of the article or photo." },
        { t: "Deliver it as usual", d: "How you publish does not change. You can add a link for checking." },
        { t: "Readers and partners check it", d: "They see whether the article or photo they have matches the registered one. It is free and needs no account." },
      ],
      shows: ["That it came from the registered publisher", "When it was registered", "That it has not been altered since"],
      not: ["Whether what it says is true", "Whether a photo was edited before registration, or made with AI", "Resized or converted images (they count as different files)"],
      cases: [
        { t: "Over 40,000 unauthorized likeness and voice posts. After takedowns, models of the same people reappeared", href: "/critical/briefs/105-japro-likeness-voice-ai-provenance/" },
        { t: "Videos of fake celebrities drew 200 million views", href: "/critical/briefs/053-youtube-deepfake-likeness-provenance/" },
        { t: "SynthID, a watermark for AI images, was stripped statistically", href: "/critical/briefs/011-synthid-watermark-reverse-engineering/" },
      ],
    },
  },
};
