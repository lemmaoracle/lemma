/**
 * ブログ一覧の「ソリューションから読む」の絵（2026-12-19）。
 * 淡いライムの方眼の地に、白い角丸の札（後ろに傾いた半透明の札）と線のアイコン（styles/blog-list.css の .bi-ph）。
 * アイコンは墨の細い線にライムの印を1つだけ。線の内側は CSS で淡いライムに塗る。
 * 写真（業界ページの流用）や共有用画像も試したが、色が濁る・UI を見比べる印象になる・黒くなるのでやめた（12/19）。
 */
import type { SolutionSlug } from "./blogSolution";

const K = 'stroke="#12140e" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const L = "#a8e010";
const CHECK = (cx: number, cy: number, r = 9) =>
  `<circle cx="${String(cx)}" cy="${String(cy)}" r="${String(r)}" fill="${L}"/><path ${K} d="M${String(cx - 4)} ${String(cy)}l3 3 5-6"/>`;

export const SOLUTION_ICON: Record<SolutionSlug, string> = {
  "record-proof": `<svg viewBox="0 0 64 64" aria-hidden="true"><path ${K} d="M18 10h20l10 10v32a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2z"/><path ${K} d="M38 10v10h10M23 28h18M23 35h18M23 42h10"/>${CHECK(44, 46)}</svg>`,
  "agent-authority": `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="9" y="12" width="34" height="40" rx="6" ${K} stroke-dasharray="3 3"/><rect x="18" y="24" width="16" height="14" rx="4" ${K}/><path ${K} d="M23 31h.01M29 31h.01M26 20v4M34 31h16"/><rect x="50" y="22" width="5" height="18" rx="2" fill="${L}" stroke="#12140e" stroke-width="1.6"/></svg>`,
  "attribute-check": `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="16" width="44" height="30" rx="4" ${K}/><circle cx="21" cy="29" r="5" ${K}/><path ${K} d="M14 40c1.5-4 4-5 7-5s5.5 1 7 5M33 26h12M33 32h8M33 38h10"/>${CHECK(48, 46)}</svg>`,
  "origin-check": `<svg viewBox="0 0 64 64" aria-hidden="true"><path ${K} d="M12 26v12h8l16 10V16L20 26z"/><path ${K} d="M42 24c3 2 3 14 0 16M46 20c6 4 6 20 0 24"/>${CHECK(20, 48, 8)}</svg>`,
  impersonation: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="20" cy="22" r="7" ${K}/><path ${K} d="M8 46c2-8 7-11 12-11s10 3 12 11"/><circle cx="40" cy="22" r="7" ${K} stroke-dasharray="3 3"/><path ${K} stroke-dasharray="3 3" d="M30 38c2-2 6-3 10-3 5 0 10 3 12 11"/><path d="M46 36l9 3v6c0 6-4 9-9 11-5-2-9-5-9-11v-6z" fill="${L}" stroke="#12140e" stroke-width="1.6" stroke-linejoin="round"/><path ${K} d="M42.5 45l2.5 2.5 4-4.5"/></svg>`,
  dataless: `<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="16" rx="16" ry="6" ${K} stroke-dasharray="3 3"/><path ${K} stroke-dasharray="3 3" d="M16 16v28c0 3 7 6 16 6s16-3 16-6V16"/>${CHECK(46, 44)}</svg>`,
};

/**
 * カードの絵（記事の下の関連記事・一覧の注目の記事）。共有用画像（og/blogImage.ts）と同じ淡いライムの地に、
 * ソリューションの札をまん中に置く。題は載せない（カードの字が横にある）。
 * 2026-12-23 本人：写真は何も伝えていないので、写真のある記事もこの絵にそろえる。
 */
export function solutionCoverSvg(solution: SolutionSlug): string {
  const W = 1200;
  const H = 630;
  const size = 300;
  const rx = 72;
  const ic = 200;
  const cx = W / 2;
  const cy = H / 2;
  const x = cx - size / 2;
  const y = cy - size / 2;
  const ink = "#12140E";
  const card = (extra: string): string =>
    `<rect x="${String(x)}" y="${String(y)}" width="${String(size)}" height="${String(size)}" rx="${String(rx)}" ${extra}/>`;
  const icon = SOLUTION_ICON[solution]
    // 入れ子の <svg> にしない（カード側の CSS `.related-thumb svg { width: 100% }` が内側にも掛かる）。
    .replace(
      /<svg[^>]*>/,
      `<g transform="translate(${String(cx - ic / 2)} ${String(cy - ic / 2)}) scale(${String(ic / 64)})">`,
    )
    .replace("</svg>", "</g>")
    .replace(/fill="none"/g, 'fill="#F4F8E6"');
  return [
    `<svg viewBox="0 0 ${String(W)} ${String(H)}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">`,
    "<defs>",
    '<linearGradient id="sc-bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7FAEE"/><stop offset="1" stop-color="#EAF3CF"/></linearGradient>',
    `<pattern id="sc-grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="${ink}" stroke-opacity=".05" stroke-width="1"/></pattern>`,
    `<radialGradient id="sc-glow" gradientUnits="userSpaceOnUse" cx="${String(cx)}" cy="${String(cy + 30)}" r="520" gradientTransform="translate(0 ${String((cy + 30) * 0.45)}) scale(1 .55)"><stop offset="0" stop-color="${L}" stop-opacity=".45"/><stop offset=".7" stop-color="${L}" stop-opacity="0"/></radialGradient>`,
    '<filter id="sc-shadow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="30"/></filter>',
    "</defs>",
    `<rect width="${String(W)}" height="${String(H)}" fill="url(#sc-bg)"/>`,
    `<rect width="${String(W)}" height="${String(H)}" fill="url(#sc-grid)"/>`,
    `<rect width="${String(W)}" height="${String(H)}" fill="url(#sc-glow)"/>`,
    `<g transform="rotate(-9 ${String(cx)} ${String(cy)}) translate(-84 20)">${card(`fill="#FFFFFF" fill-opacity=".55" stroke="${ink}" stroke-opacity=".08"`)}</g>`,
    `<rect x="${String(x + 30)}" y="${String(y + 86)}" width="${String(size - 60)}" height="${String(size - 60)}" rx="${String(rx)}" fill="${ink}" fill-opacity=".3" filter="url(#sc-shadow)"/>`,
    card(`fill="#FFFFFF" stroke="${ink}" stroke-opacity=".12"`),
    icon,
    "</svg>",
  ].join("");
}
