/**
 * ブログの下書きの AI の事実確認（2026-12-18 CLUBS の回覧にそろえる）。
 *
 * 記事の頭の `factCheck: { by, at, rev, ref }` は CLUBS（frame00/clubsx）の
 * `node scripts/blog-factcheck.mjs --file <posts の .ja.md>` が書く。rev は題名・要約・本文の
 * 指紋で、式は clubsx の scripts/blog-factcheck-rev.mjs と同じ（変えるときは両方）。
 * Brief の指紋（lib/factCheck.ts・題名と本文だけ）とは式が違うので混ぜない。
 */
export const blogFactRevOf = (title: string, abstract: string, body: string): string => {
  const s = `${title}\n${abstract}\n${body}`;
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
};

export interface BlogFactCheck {
  readonly by: string;
  readonly at: string;
  readonly rev: string;
  readonly ref?: string;
}

const REF = /^https:\/\/github\.com\/(?:frame00\/clubsx|lemmaoracle\/posts)\/pull\/\d+(#[\w-]+)?$/;

/** 頭の factCheck を読む（by と YYYY.MM.DD の at が無ければ無いもの）。 */
export const blogFactCheckOf = (raw: unknown): BlogFactCheck | undefined => {
  const f = (raw ?? {}) as { by?: unknown; at?: unknown; rev?: unknown; ref?: unknown };
  const by = typeof f.by === "string" ? f.by.trim() : "";
  const at = typeof f.at === "string" ? f.at.trim() : "";
  if (!by || !/^\d{4}\.\d{2}\.\d{2}$/.test(at)) return undefined;
  const ref = typeof f.ref === "string" && REF.test(f.ref.trim()) ? f.ref.trim() : undefined;
  return { by, at, rev: typeof f.rev === "string" ? f.rev : "", ...(ref ? { ref } : {}) };
};

/** 札の文と状態（lib/factCheck.ts の factCheckLabel と同じ言い方）。 */
export const blogFactCheckLabel = (
  f: BlogFactCheck | undefined,
  raw: { title: string; abstract: string; body: string } | undefined,
  locale: "ja" | "en" = "ja",
): { text: string; state: "ok" | "stale" | "none" } => {
  const ja = locale === "ja";
  if (!f) return { text: ja ? "AI の事実確認：まだ" : "AI fact-check: not yet", state: "none" };
  const m = f.at.match(/^\d{4}\.(\d{2})\.(\d{2})$/);
  const md = m ? `${String(Number(m[1]))}/${String(Number(m[2]))}` : f.at;
  const fresh = !!raw && f.rev === blogFactRevOf(raw.title, raw.abstract, raw.body);
  return fresh
    ? { text: ja ? `AI の事実確認 ✓ ${f.by}・${md}` : `AI fact-check ✓ ${f.by} · ${md}`, state: "ok" }
    : {
        text: ja
          ? `AI の事実確認：${f.by}・${md}（確認のあと変更あり）`
          : `AI fact-check: ${f.by} · ${md} (changed since)`,
        state: "stale",
      };
};
