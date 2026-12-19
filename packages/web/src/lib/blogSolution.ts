/**
 * ブログ記事 → 6つのソリューションのどれへ送るか（2026-12-19・ブログからの回遊）。
 * エンタープライズの商談はソリューションから始まるので、記事の下に「この記事のソリューション」を1枚出す。
 * 記事のタグで決める。上から順に見て、最初に当たったもの。どれにも当たらなければ出さない。
 */
export type SolutionSlug =
  | "impersonation"
  | "dataless"
  | "agent-authority"
  | "attribute-check"
  | "origin-check"
  | "record-proof";

const RULES: ReadonlyArray<readonly [SolutionSlug, ReadonlyArray<string>]> = [
  ["impersonation", ["impersonation", "bec", "fraud", "accounts-payable", "reconciliation"]],
  ["origin-check", ["verifiable-origin", "origin-verification", "j-alert", "emergency-alerts", "content-authenticity", "c2pa"]],
  // 記録の証明がはっきりした場面（医療・事故対応・導入事例・公共）は、ほかのタグより先に。
  ["record-proof", ["healthcare", "incident-response", "case-study", "public-sector"]],
  ["attribute-check", ["selective-disclosure", "attribute-verification", "kyc-aml", "did", "authentication", "seal"]],
  ["agent-authority", ["agent-authority", "agent-security", "ai-agents", "x402", "mcp", "pre-execution-attestation", "verifiable-intent", "ap2", "agent-payments", "access-control"]],
  ["dataless", ["privacy", "privacy-preserving-ai", "lending", "rag"]],
  ["record-proof", ["audit-trail", "compliance", "regulatory-compliance", "healthcare", "incident-response", "case-study", "public-sector", "provenance"]],
];

export function solutionForTags(tags: ReadonlyArray<string> | undefined): SolutionSlug | null {
  const set = new Set(tags ?? []);
  const hit = RULES.find(([, keys]) => keys.some((k) => set.has(k)));
  return hit ? hit[0] : null;
}

const SLUGS: ReadonlyArray<SolutionSlug> = ["impersonation", "dataless", "agent-authority", "attribute-check", "origin-check", "record-proof"];

/**
 * 記事のソリューション。frontmatter の `solution` があればそれ（"none" は出さない）、無ければタグで決める。
 * タグだけだと外れる記事がある（例：帳簿の突き合わせが reconciliation でなりすまし対策に入る）ので、外れるものは記事に書く。
 */
export function solutionOf(post: { readonly solution?: string; readonly tags?: ReadonlyArray<string> }): SolutionSlug | null {
  if (post.solution === "none") return null;
  if (post.solution && (SLUGS as ReadonlyArray<string>).includes(post.solution)) return post.solution as SolutionSlug;
  return solutionForTags(post.tags);
}

/** 名前と一言はヘッダーのソリューションの段と同じ。 */
export const SOLUTION_TEXT: Record<SolutionSlug, { ja: [string, string]; en: [string, string] }> = {
  impersonation: { ja: ["なりすまし対策", "本物そっくりの依頼を、実行の直前で止める"], en: ["Impersonation protection", "Verify the requester before money moves"] },
  dataless: { ja: ["持たないデータ基盤", "預からずに、条件だけを確かめる"], en: ["Privacy-preserving verification", "Check the condition without holding the data"] },
  "agent-authority": { ja: ["AI エージェントの権限", "任せる前に、任せた範囲を確かめる"], en: ["AI agent authorization", "Check the delegated scope before it acts"] },
  "attribute-check": { ja: ["本人・年齢・資格の確認", "値を見せずに確かめる"], en: ["Identity, age and credential checks", "Check without showing the values"] },
  "origin-check": { ja: ["公式発信の発信元の確認", "改ざんされていないかを確かめる"], en: ["Verifiable official announcements", "Check it has not been altered"] },
  "record-proof": { ja: ["記録・書類の証明", "記録に、証明を付けて渡す"], en: ["Verifiable records and documents", "Records clients can check"] },
};
