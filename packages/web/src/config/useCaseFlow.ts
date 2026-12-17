/**
 * 業務の例の「使い方」に添える照合の図（スラッグ単位・日本語）。
 * 原本は内側に留まり、条件を満たすことの証明だけが外へ出ることを線で見せる。
 */
import type { Locale } from "../i18n/translations";

export interface UseCaseFlow {
  /** 境界の内と外の呼び名。原本が留まる側と、証明が届く側。 */
  readonly insideLabel: string;
  readonly outsideLabel: string;
  /** 境界に添える一言。何が越えないのかを言い切る。 */
  readonly boundaryNote: string;
  /** 照合する 2 つの源。 */
  readonly aLabel: string;
  readonly aItems: ReadonlyArray<string>;
  readonly bLabel: string;
  readonly bItems: ReadonlyArray<string>;
  /** 合流点のラベル（既定「照合」）。 */
  readonly opLabel: string;
  /** 照合の結果＝相手に渡る述語。 */
  readonly results: ReadonlyArray<string>;
  /** 境界を越えるものの呼び名。 */
  readonly crossLabel: string;
  /** 受け手と、その人がすること。 */
  readonly toLabel: string;
  readonly toNote: string;
}

const FLOWS: Readonly<
  Record<string, Partial<Readonly<Record<Locale, UseCaseFlow>>> | undefined>
> = {
  "kyc-aml-selective-disclosure": {
    ja: {
      insideLabel: "自社のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "本人属性は、ここを越えない",
      aLabel: "照合対象：本人の属性",
      aItems: ["氏名・住所", "生年月日", "取引履歴"],
      bLabel: "照合先：KYC/AML の要件",
      bItems: ["年齢", "居住地", "制裁リスト"],
      opLabel: "照合",
      results: ["18 歳以上", "制裁リストに非該当"],
      crossLabel: "証明",
      toLabel: "委託先・提携先・監査人・当局",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "counterparty-screening": {
    ja: {
      insideLabel: "自社のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "原本は、ここを越えない",
      aLabel: "照合対象：取引先の情報",
      aItems: ["社名・法人番号", "代表者・役員", "所在地"],
      bLabel: "照合先：与信・反社データベース",
      bItems: ["反社・制裁リスト", "信用情報", "取引制限国"],
      opLabel: "照合",
      results: ["反社リストに非該当", "与信区分が基準以上"],
      crossLabel: "証明",
      toLabel: "取引先・グループ会社・監査人",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "age-eligibility-verification": {
    ja: {
      insideLabel: "自社のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "生年月日は、ここを越えない",
      aLabel: "照合対象：購入者の属性",
      aItems: ["生年月日", "本人確認書類"],
      bLabel: "照合先：販売資格の条件",
      bItems: ["年齢の下限（20 歳以上 等）", "商品区分ごとの条件"],
      opLabel: "照合",
      results: ["20 歳以上"],
      crossLabel: "証明",
      toLabel: "レジ・EC・監査",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "supplier-credential-verification": {
    ja: {
      insideLabel: "自社のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "証書の原本は、ここを越えない",
      aLabel: "照合対象：仕入先の証書",
      aItems: ["許認可", "ISO 認証", "保険証券"],
      bLabel: "照合先：有効条件",
      bItems: ["有効期限", "適用範囲", "取引の要件"],
      opLabel: "照合",
      results: ["許認可が有効", "ISO が有効期限内"],
      crossLabel: "証明",
      toLabel: "発注部門・監査人",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "credential-presentation": {
    ja: {
      insideLabel: "学校のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "成績・個人情報は、ここを越えない",
      aLabel: "照合対象：応募者の学歴・在籍",
      aItems: ["在籍・卒業の記録", "成績", "学籍の個人情報"],
      bLabel: "照合先：募集要件",
      bItems: ["学位・課程", "卒業／在籍の別", "取得の時期"],
      opLabel: "照合",
      results: ["卒業している", "在籍中である"],
      crossLabel: "証明",
      toLabel: "採用・審査部門・委託元",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "qualified-worker-attestation": {
    ja: {
      insideLabel: "自社のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "資格の内訳・個人情報は、ここを越えない",
      aLabel: "照合対象：作業者の資格・受講記録",
      aItems: ["保有資格", "安全教育の受講記録", "更新の履歴"],
      bLabel: "照合先：配置要件",
      bItems: ["必要な資格", "安全教育の要件", "有効期限"],
      opLabel: "照合",
      results: ["資格が有効", "安全教育を修了"],
      crossLabel: "証明",
      toLabel: "元請・発注者・監査",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "store-network-compliance": {
    ja: {
      insideLabel: "各店のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "証書の原本は、ここを越えない",
      aLabel: "照合対象：各店の証書",
      aItems: ["営業許可", "衛生の記録", "保険証券"],
      bLabel: "照合先：有効条件",
      bItems: ["有効期限", "店舗ごとの要件", "更新の状態"],
      opLabel: "照合",
      results: ["営業許可が有効", "保険が有効"],
      crossLabel: "証明",
      toLabel: "本部・監査・行政",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "benefit-eligibility-proof": {
    ja: {
      insideLabel: "審査する側のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "所得・世帯の情報は、ここを越えない",
      aLabel: "照合対象：申請者の属性",
      aItems: ["所得", "世帯", "居住"],
      bLabel: "照合先：受給要件",
      bItems: ["所得の上限", "世帯の条件", "居住の要件"],
      opLabel: "照合",
      results: ["受給資格あり"],
      crossLabel: "証明",
      toLabel: "窓口・監査",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "public-procurement-attestation": {
    ja: {
      insideLabel: "自社のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "資格証・納税情報は、ここを越えない",
      aLabel: "照合対象：入札者の資格",
      aItems: ["資格等級", "許認可", "納税の状態"],
      bLabel: "照合先：調達要件",
      bItems: ["必要な等級", "必要な許認可", "排除条件"],
      opLabel: "照合",
      results: ["入札資格あり"],
      crossLabel: "証明",
      toLabel: "発注機関・監査",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
  "work-fitness-attestation": {
    ja: {
      insideLabel: "自社のなか",
      outsideLabel: "相手のところ",
      boundaryNote: "健診結果・受講履歴は、ここを越えない",
      aLabel: "照合対象：スタッフの健康・研修",
      aItems: ["健康診断の結果", "検便・衛生の記録", "研修の受講履歴"],
      bLabel: "照合先：就業要件",
      bItems: ["健診の要件", "衛生の基準", "特別教育の要件"],
      opLabel: "照合",
      results: ["健康確認が有効", "必要な研修を修了"],
      crossLabel: "証明",
      toLabel: "配属・現場・監査",
      toNote: "条件を満たすかだけを確かめる",
    },
  },
};

export function getUseCaseFlow(
  slug: string,
  locale: Locale,
): UseCaseFlow | undefined {
  return FLOWS[slug]?.[locale];
}
