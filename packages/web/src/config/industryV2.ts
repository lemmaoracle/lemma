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
  /** 示せること・示さないことの下に添える1段（根拠の引用など）。省くと出さない。 */
  readonly note?: string;
  /** 業界ごとに言い換える見出し・リンク・結びの文。省くとメディアの言い方。 */
  readonly casesHeading?: string;
  readonly compare?: string;
  readonly ctaD?: string;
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

export const HEALTHCARE: IndustryV2 = {
  slug: "healthcare",
  theme: "records",
  askTheme: "dataless",
  copy: {
    ja: {
      name: "医療・ヘルスケア",
      h1: "カルテも資格の記録も、改ざんされていないと示せる。",
      lead: "確定した診療記録や、発行した資格・研修の記録に、証明を登録します。そのあと1文字でも書き換えられていれば、監査する人や受け入れ先が自分で確かめて気づけます。カルテの本文や個人情報は Lemma に送りません。",
      eye: {
        ok: { t: "確定した診療記録", d: "改ざんされていません" },
        okPrint: "0x68d4…",
        ng: { t: "確定のあとに書き換えた記録", d: "書き換えられています" },
        ngPrint: "0x3b07…",
      },
      now: [
        { t: "電子カルテ・診療記録", d: "確定のあとに改ざんされていないかを、監査や他院への提供のときに確かめる。", href: "/solutions/record-proof/" },
        { t: "資格・研修の記録", d: "着任の前に、コピーを集めずに資格や研修の記録を確かめる。", href: "/solutions/attribute-check/" },
      ],
      asks: [
        { t: "就業要件・健診の確認", d: "健康情報は渡さずに、要件を満たすことだけを示す。", topic: "就業要件の照合（健康情報を渡さない）" },
        { t: "治験・臨床研究データの来歴", d: "データは渡さずに、どのデータから出た結果かを示す。", topic: "治験・臨床研究データの来歴" },
      ],
      stepsHeading: "確定するときに登録し、監査や受け入れ先が確かめる。",
      steps: [
        { t: "確定するときに、登録する", d: "電子カルテの確定や記録の発行の流れから、記録の指紋を登録します。本文は送りません。" },
        { t: "いつもどおり、渡す", d: "記録の渡し方は変わりません。確かめるためのリンクを添えられます。" },
        { t: "受け取った人が、確かめる", d: "監査する人や受け入れ先が、手元の記録が登録したものと同じかを見ます。無料で、アカウントも要りません。" },
      ],
      shows: ["登録した医療機関・発行元が出したものであること", "登録した日時", "登録のあと、改ざんされていないこと"],
      not: ["記録の内容が正しいかどうか", "誰が入力し、確定したか（電子カルテの識別と認証で担います）", "ガイドラインが求める電子署名・タイムスタンプの代わり"],
      note: "厚生労働省のガイドライン（第7.0版・システム運用編 14.3）は、電子カルテの真正性を「正当な権限で作成された記録に対し、虚偽入力、書換え、消去及び混同が防止されており、かつ、第三者から見て作成の責任の所在が明確であること」としています。Lemma が受け持つのは、このうち確定のあとに書換え・消去が起きていないことを、院外の人が確かめられるところです。",
      casesHeading: "確認が形だけになったとき、起きたこと",
      compare: "電子署名やタイムスタンプとの違い →",
      ctaD: "どの記録から始めるか。いまの確定と発行の流れに合わせて、ご提案します。",
      cases: [
        { t: "「破砕済み」の前提のまま、患者 18 万人分の HDD が中古市場に流れた", href: "/critical/briefs/065-hokkaido-hospital-hdd-disposal/" },
        { t: "単一アカウントの侵入が、米国医療請求処理の3分の1を数週間止めた", href: "/critical/briefs/083-change-healthcare-mfa-credential-access/" },
        { t: "レセプト審査の「1秒以上の目視」が、画面を自動で進めるツールで満たされていた", href: "/critical/briefs/137-ssk-receipt-review-screen-display-proof/" },
      ],
    },
    en: {
      name: "Healthcare",
      h1: "Show that charts and credential records have not been altered.",
      lead: "Register a proof when a medical record is finalized or a license or training record is issued. If even one character is changed afterward, auditors and receiving organizations can find out by checking for themselves. The chart and personal data are not sent to Lemma.",
      eye: {
        ok: { t: "Finalized medical record", d: "Not altered" },
        okPrint: "0x68d4…",
        ng: { t: "Record rewritten after sign-off", d: "Altered" },
        ngPrint: "0x3b07…",
      },
      now: [
        { t: "EHRs and medical records", d: "Check that a record is as it was when finalized, at audits or when shared with another hospital.", href: "/solutions/record-proof/" },
        { t: "License and training records", d: "Check licenses and training before someone starts, without collecting copies.", href: "/solutions/attribute-check/" },
      ],
      asks: [
        { t: "Fitness-to-work and health checks", d: "Show only that requirements are met, without handing over health data.", topic: "Fitness-to-work checks without health data" },
        { t: "Provenance of clinical trial data", d: "Show which data a result came from, without handing over the data.", topic: "Provenance of clinical trial data" },
      ],
      stepsHeading: "Register at sign-off. Auditors and receiving organizations check.",
      steps: [
        { t: "Register at sign-off", d: "Your EHR sign-off or record-issuing flow registers the record's fingerprint. The content is not sent." },
        { t: "Hand it over as usual", d: "How you share records does not change. You can add a link for checking." },
        { t: "The recipient checks it", d: "Auditors and receiving organizations see whether the record they have matches the registered one. It is free and needs no account." },
      ],
      shows: ["That it came from the registered hospital or issuer", "When it was registered", "That it has not been altered since"],
      not: ["Whether the content of the record is correct", "Who entered and signed off the record (your EHR's identification and authentication covers this)", "A substitute for the electronic signatures and timestamps the guideline requires"],
      note: "Japan's Ministry of Health, Labour and Welfare guideline (version 7.0, System Operations volume, 14.3) defines EHR authenticity as records created under proper authority being protected from false entry, rewriting, deletion and mix-ups, with responsibility for their creation clear to a third party. Lemma covers the part where people outside the hospital can check that nothing was rewritten or deleted after sign-off.",
      casesHeading: "When the check became a formality",
      compare: "Compared with e-signatures and timestamps →",
      ctaD: "We suggest which records to start with, based on how you finalize and issue them today.",
      cases: [
        { t: "Drives holding 180,000 patients' data were assumed shredded — and sold online", href: "/critical/briefs/065-hokkaido-hospital-hdd-disposal/" },
        { t: "One compromised account halted a third of US medical-claims processing for weeks", href: "/critical/briefs/083-change-healthcare-mfa-credential-access/" },
        { t: "A \"look for at least one second\" target in claims review was met by a tool that advanced screens automatically", href: "/critical/briefs/137-ssk-receipt-review-screen-display-proof/" },
      ],
    },
  },
};
