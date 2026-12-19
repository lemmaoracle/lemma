/**
 * ブログ一覧の「ソリューションから読む」の絵（2026-12-19）。
 * 場面の写真（業界ページの写真を流用・白黒寄りにライムの色味でそろえる）＋白い丸に線のアイコン。
 * アイコンは墨の細い線にライムの印を1つだけ。写真は、ソリューションごとに選び直すまでの仮。
 */
import type { SolutionSlug } from "./blogSolution";

export const SOLUTION_PHOTO: Record<SolutionSlug, string> = {
  "record-proof": "/industry/public-sector.jpg",
  "agent-authority": "/industry/developers.jpg",
  "attribute-check": "/industry/retail.jpg",
  "origin-check": "/industry/media.jpg",
  impersonation: "/industry/finance.jpg",
  dataless: "/industry/healthcare.jpg",
};

const K = 'stroke="#12140e" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const L = "#a8e010";
const CHECK = (cx: number, cy: number, r = 9) =>
  `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${L}"/><path ${K} d="M${cx - 4} ${cy}l3 3 5-6"/>`;

export const SOLUTION_ICON: Record<SolutionSlug, string> = {
  "record-proof": `<svg viewBox="0 0 64 64" aria-hidden="true"><path ${K} d="M18 10h20l10 10v32a2 2 0 0 1-2 2H18a2 2 0 0 1-2-2V12a2 2 0 0 1 2-2z"/><path ${K} d="M38 10v10h10M23 28h18M23 35h18M23 42h10"/>${CHECK(44, 46)}</svg>`,
  "agent-authority": `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="9" y="12" width="34" height="40" rx="6" ${K} stroke-dasharray="3 3"/><rect x="18" y="24" width="16" height="14" rx="4" ${K}/><path ${K} d="M23 31h.01M29 31h.01M26 20v4M34 31h16"/><rect x="50" y="22" width="5" height="18" rx="2" fill="${L}" stroke="#12140e" stroke-width="1.6"/></svg>`,
  "attribute-check": `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="16" width="44" height="30" rx="4" ${K}/><circle cx="21" cy="29" r="5" ${K}/><path ${K} d="M14 40c1.5-4 4-5 7-5s5.5 1 7 5M33 26h12M33 32h8M33 38h10"/>${CHECK(48, 46)}</svg>`,
  "origin-check": `<svg viewBox="0 0 64 64" aria-hidden="true"><path ${K} d="M12 26v12h8l16 10V16L20 26z"/><path ${K} d="M42 24c3 2 3 14 0 16M46 20c6 4 6 20 0 24"/>${CHECK(20, 48, 8)}</svg>`,
  impersonation: `<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="20" cy="22" r="7" ${K}/><path ${K} d="M8 46c2-8 7-11 12-11s10 3 12 11"/><circle cx="40" cy="22" r="7" ${K} stroke-dasharray="3 3"/><path ${K} stroke-dasharray="3 3" d="M30 38c2-2 6-3 10-3 5 0 10 3 12 11"/><path d="M46 36l9 3v6c0 6-4 9-9 11-5-2-9-5-9-11v-6z" fill="${L}" stroke="#12140e" stroke-width="1.6" stroke-linejoin="round"/><path ${K} d="M42.5 45l2.5 2.5 4-4.5"/></svg>`,
  dataless: `<svg viewBox="0 0 64 64" aria-hidden="true"><ellipse cx="32" cy="16" rx="16" ry="6" ${K} stroke-dasharray="3 3"/><path ${K} stroke-dasharray="3 3" d="M16 16v28c0 3 7 6 16 6s16-3 16-6V16"/>${CHECK(46, 44)}</svg>`,
};
