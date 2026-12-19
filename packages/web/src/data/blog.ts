/**
 * Blog data layer.
 * Fetches Markdown articles from a dedicated GitHub repository at build time.
 * Supports bilingual posts via filename: post-entry.en.md, post-entry.ja.md
 * (plain .md is treated as locale "en" for backward compatibility).
 *
 * Environment variables:
 *   LEMMA_POSTS_REPO   — "owner/repo" (e.g. "lemmaoracle/blog-posts")
 *   LEMMA_POSTS_BRANCH — branch to read from (default: "main")
 *   LEMMA_POSTS_PATH   — subdirectory inside the repo (default: root)
 *   LEMMA_GH_TOKEN     — PAT for private repos / higher rate limits (optional)
 */

import matter from "gray-matter";
import { marked } from "marked";
import type { Tokens } from "marked";
import { createHighlighter } from "shiki";
import { LEMMA_CODE_THEME } from "../lib/codeTheme";
import { cloneRepoToTemp, readMarkdownFiles, removeTempRepo } from "../lib/postsRepo";
import { showDrafts } from "../lib/briefDrafts";
import { blogFactCheckOf } from "../lib/blogFactCheck";
import { join } from "node:path";

export type BlogLocale = "en" | "ja";

export interface RelatedLink {
  readonly label: string;
  readonly href: string;
}

export interface Heading {
  readonly id: string;
  readonly text: string;
  readonly level: number;
}

export interface BlogPost {
  readonly slug: string;
  readonly locale: BlogLocale;
  readonly date: string;
  /** Primary category — drives section grouping and the primary chip on cards. */
  readonly category: string;
  /**
   * Optional cross-cutting categories. A post with `secondary_categories:
   * ["Announcements"]` in its frontmatter surfaces in the Announcements
   * category archive in addition to its primary category. Mirrors the
   * Critical Brief primary / secondary pattern.
   */
  readonly secondaryCategories?: ReadonlyArray<string>;
  readonly section: string;
  readonly title: string;
  /**
   * Optional short title for the OG card + og:title / twitter:title.
   * The full `title` stays as the H1 and <title> (SEO); this lets the
   * shareable card carry a punchier headline that wraps cleanly.
   * Falls back to `title` when absent.
   */
  readonly ogTitle?: string;
  readonly abstract: string;
  readonly body: string;
  readonly categoryColor?: string;
  readonly cover?: string;
  /**
   * ビジネス読者向けか（Latest news 枠3 に出るのは "business" のみ）。
   * 2値のみ・それ以外の値や欠落は undefined（= 枠3 に出ない）。
   * 指示書: `Lemma_Latest news_出し分け設計_v1_2026-08-04.md` §2。
   */
  readonly audience?: "business" | "technical";
  /**
   * この記事を出す業界（`/solutions/use-cases/<slug>/` の slug）。任意・複数可。
   * 業界ページの Latest news 枠3 が、この記事を「その業界の記事」として
   * 選ぶために使う（設計 v1 §5）。省略時は業種横断の扱いで、業界一致が
   * 1本も無い業界のフォールバックとしてのみ現れる。
   */
  readonly industries?: ReadonlyArray<string>;
  /**
   * 写真カバーのサイト内パス（例: `/assets/covers/<slug>.jpg`）。
   * public/ 配下にファイルが実在するときだけ写真カバーになり、無ければ
   * 抽象パターンに落ちる — 実在判定は `lib/coverPhoto.ts`。ここでパスを
   * 素通しするだけなのは、写真の未着でビルドを落とさないため。
   */
  readonly coverPhoto?: string;
  /**
   * 生成カバーに載せる主文（1要素 = 1行）。改行は書き手が決める。
   * `tags` に `case-study` を持つ記事で `lib/caseStudyCover.ts` が使う。
   * 省略時はカバーにタイトルの前半を出さず、ラベルだけの版面になる。
   */
  readonly coverLines?: ReadonlyArray<string>;
  readonly tags?: ReadonlyArray<string>;
  /**
   * この記事のソリューション（frontmatter の `solution`・2026-12-19）。
   * 6つの slug（lib/blogSolution.ts）か "none"。省略時はタグで決める（solutionOf）。
   */
  readonly solution?: string;
  readonly relatedLinks?: ReadonlyArray<RelatedLink>;
  readonly headings: ReadonlyArray<Heading>;
  readonly readingTime: number;
  /**
   * 下書き（frontmatter の `draft: true`・2026-12-18 CLUBS の回覧にそろえる）。本番のビルドでは
   * 読み込みで外れ、prerelease と手元にだけ出る（判定は lib/briefDrafts.ts の showDrafts と同じ）。
   */
  readonly draft?: boolean;
  /** AI の事実確認（frontmatter の `factCheck`・CLUBS の回覧と同じ形・lib/blogFactCheck.ts）。 */
  readonly factCheck?: { readonly by: string; readonly at: string; readonly rev: string; readonly ref?: string };
  /** 事実確認の指紋を照らす元（frontmatter の生の題名・要約と、Markdown の本文）。下書きだけ持つ。 */
  readonly rawForFactCheck?: { readonly title: string; readonly abstract: string; readonly body: string };
}

/**
 * Comparable form of a post `date`.
 *
 * Almost every post writes `YYYY.MM.DD`, but `faq.{ja,en}.md` writes
 * `YYYY-MM-DD`. Compared as raw strings those never meet: `-` (0x2D) sorts
 * before `.` (0x2E), so a hyphenated date lands before every dotted date in
 * the same year regardless of the day. Both forms are zero-padded, so
 * normalizing the separator makes them compare correctly.
 */
const dateKey = (date: string): string => date.replace(/-/g, ".");

/**
 * Sort posts newest first, breaking ties by slug.
 *
 * `date` carries no time component, so when two posts share a day there is no
 * fact that makes one newer. Returning 0 for that case would hand the order to
 * whatever the input order happens to be — for the blog that is the order the
 * GitHub Contents API returned, which is outside our control and undocumented.
 * Deciding it by slug keeps the order stable across builds.
 *
 * The previous comparator returned 1 on a tie, i.e. "a sorts after b", so a
 * stable sort actively reordered same-day posts instead of leaving them be.
 *
 * A ja/en pair shares both `date` and `slug` and so still compares equal; no
 * caller depends on that order, since every one of them filters by locale.
 */
export const byDateDesc = <T extends { readonly date: string; readonly slug: string }>(
  a: T,
  b: T,
): number => {
  const [ka, kb] = [dateKey(a.date), dateKey(b.date)];
  return ka === kb ? (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0) : ka > kb ? -1 : 1;
};

/**
 * Return true if the post surfaces under the given category — either as
 * its primary `category` or via `secondary_categories`. Use this anywhere
 * a category archive page, filter pill, or category count is computed.
 */
export const postInCategory = (post: BlogPost, category: string): boolean =>
  post.category === category || (post.secondaryCategories?.includes(category) ?? false);

export interface BlogSection {
  readonly section: string;
  readonly posts: ReadonlyArray<BlogPost>;
}

/* ── Config ─────────────────────────────────────────────────────── */

const POSTS_REPO = import.meta.env.LEMMA_POSTS_REPO || "";
const POSTS_BRANCH = import.meta.env.LEMMA_POSTS_BRANCH || "main";
const POSTS_PATH = import.meta.env.LEMMA_POSTS_PATH || "";
const GH_TOKEN = import.meta.env.LEMMA_GH_TOKEN || "";

const SECTION_ORDER: ReadonlyArray<string> = ["Essays", "Changelog", "Field Notes"];

const categoryColorByCategory: Readonly<Record<string, string>> = {
  Research: "#2563EB",
  Foundations: "#7C3AED",
  Theory: "#059669",
  Release: "#DC2626",
  Application: "#EA580C",
  Tutorial: "#0891B2",
  Industry: "#10B981",
  Solutions: "#8B5CF6",
  Technical: "#3B82F6",
  Announcements: "#F59E0B",
};

const defaultSectionByCategory: Readonly<Record<string, string>> = {
  Release: "Changelog",
  Application: "Field Notes",
  Announcements: "Changelog",
};

/* ── Blog post taxonomy ─────────────────────────────────────────────
 * The canonical essay categories, in display order. Single source of
 * truth for category filter pills, category archive pages
 * (/blog/category/<slug>), and the article breadcrumb link.
 */
export const BLOG_CATEGORIES = ["Industry", "Solutions", "Technical", "Announcements"] as const;
export type BlogCategory = (typeof BLOG_CATEGORIES)[number];

export const isBlogCategory = (c: string): c is BlogCategory =>
  (BLOG_CATEGORIES as ReadonlyArray<string>).includes(c);

/** URL slug for a category archive page, e.g. "Solutions" → "solutions". */
export const categorySlug = (category: string): string => category.toLowerCase();

/* Doc/guide categories (EN + JA labels) — these render in their own
 * sections on the blog index and are excluded from the essay feed and
 * the category pills. */
const DOC_CATEGORIES: ReadonlyArray<string> = ["Guides", "Foundations", "ガイド", "基盤"];

/** True for guide/foundation posts (either locale's label). */
export const isDocCategory = (category: string): boolean => DOC_CATEGORIES.includes(category);

/* ── Tag → destination mapping ──────────────────────────────────────
 * Used by BlogArticleTemplate to render end-of-article tag chips as
 * navigation back into Pillar / UseCase / glossary pages. Tags without
 * a destination here render as plain (non-link) chips.
 *
 * Locale-aware: getTagDestination prepends the page base so /ja/ posts
 * link to /ja/pillars/... / /ja/use-cases/... / /ja/glossary/...
 */
const TAG_DESTINATIONS: Readonly<Record<string, string>> = {
  // Pillars
  "verifiable-origin": "/pillars/#provenance",
  "verifiable-ai": "/pillars/#inference",
  "agent-security": "/pillars/#authority",
  "agent-authority": "/pillars/#authority",
  compliance: "/pillars/#attribute",
  // Use cases
  "financial-services": "/solutions/use-cases/kyc-aml-selective-disclosure/",
  // Glossary
  provenance: "/glossary/provenance/",
  "zk-proof": "/glossary/zk-proof/",
  "selective-disclosure": "/glossary/selective-disclosure/",
  "agentic-payments": "/glossary/agentic-payments/",
  "ai-agents": "/glossary/agentic-payments/",
  // Trust Layer overview fallback for concepts that span multiple pillars
  "pre-execution-attestation": "/pillars/",
  "trust-layer": "/pillars/",
};

export function getTagDestination(tag: string, base: string): string | undefined {
  const path = TAG_DESTINATIONS[tag];
  if (!path) return undefined;
  return `${base}${path}`;
}

/* ── Internal types ─────────────────────────────────────────────── */

interface PostFrontmatter {
  readonly slug?: string;
  readonly date?: string;
  readonly category?: string;
  readonly secondary_categories?: ReadonlyArray<string>;
  readonly section?: string;
  readonly title?: string;
  readonly ogTitle?: string;
  readonly abstract?: string;
  readonly categoryColor?: string;
  readonly cover?: string;
  readonly audience?: string;
  readonly industries?: ReadonlyArray<string>;
  readonly coverPhoto?: string;
  readonly coverLines?: ReadonlyArray<string>;
  readonly tags?: ReadonlyArray<string>;
  readonly solution?: string;
  readonly relatedLinks?: ReadonlyArray<RelatedLink>;
  readonly draft?: boolean;
  readonly factCheck?: { readonly by?: unknown; readonly at?: unknown; readonly rev?: unknown; readonly ref?: unknown };
}

/* ── Posts repo fetching (git clone at build time) ────────────── */

const fetchMarkdownEntries = (): Promise<
  ReadonlyArray<{ readonly name: string; readonly content: string }>
> =>
  POSTS_REPO
    ? cloneRepoToTemp({
        repo: POSTS_REPO,
        branch: POSTS_BRANCH,
        path: POSTS_PATH,
        token: GH_TOKEN || undefined,
      })
        .then(({ dir }) => {
          // A build must not fail because GitHub is briefly unreachable. If the
          // clone fails, warn and fall back to an empty list so the rest of
          // the site builds (the blog surface is hidden).
          const postsDir = POSTS_PATH ? join(dir, POSTS_PATH) : dir;
          return readMarkdownFiles(postsDir).finally(() => removeTempRepo(dir));
        })
        .catch((error: unknown) => {
          console.warn(
            `[blog] could not clone posts repo — building without blog posts: ${String(
              error instanceof Error ? error.message : error,
            )}`,
          );
          return [];
        })
    : (async () => {
        console.warn("[blog] LEMMA_POSTS_REPO is not set — returning empty list.");
        return Promise.resolve([]);
      })();

/* ── Locale from filename: *.en.md, *.ja.md, or *.md (en) ──────── */

const LOCALE_SUFFIX = /\.(en|ja)\.md$/;

function localeAndSlugFromFilename(
  filename: string,
): { locale: BlogLocale; slug: string } | undefined {
  const match = filename.match(LOCALE_SUFFIX);
  return match
    ? { locale: match[1] as BlogLocale, slug: filename.replace(LOCALE_SUFFIX, "") }
    : filename.endsWith(".md")
      ? { locale: "en", slug: filename.replace(/\.md$/, "") }
      : undefined;
}

/** モックの配色（keyword=ライム／comment=グレー／string=セージ）。§2.2。 */
const BLOG_CODE_THEME = LEMMA_CODE_THEME;

const BLOG_CODE_LANGS = [
  "bash",
  "css",
  "diff",
  "html",
  "javascript",
  "js",
  "json",
  "jsonc",
  "markdown",
  "md",
  "plaintext",
  "shell",
  "solidity",
  "sql",
  "text",
  "ts",
  "typescript",
  "yaml",
  "yml",
] as const;

const escapeCodeHtml = (raw: string): string =>
  raw.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/* ── Cover URL resolution ───────────────────────────────────────── */

function joinPaths(...parts: string[]): string {
  return parts
    .filter(Boolean)
    .map((part) => part.replace(/^\/+|\/+$/g, "")) // 前後のスラッシュを削除
    .filter(Boolean)
    .join("/");
}

/**
 * `cover` の値を URL に直す。
 *
 * 先頭が `/` のものは**サイト内の絶対パス**（`/assets/covers/<slug>.jpg`）なので
 * 素通しする——posts リポジトリのファイルではないため raw の URL に混ぜない
 * （カバー・OGP生成 v2 §A-5）。リポジトリ相対の値は従来どおり raw に解決する。
 */
function resolveCoverUrl(relativePath: string): string {
  return !relativePath || !POSTS_REPO || relativePath.startsWith("/")
    ? relativePath
    : relativePath.startsWith("http://") || relativePath.startsWith("https://")
      ? relativePath
      : (() => {
          const repo = POSTS_REPO;
          const branch = POSTS_BRANCH;
          const fullPath = joinPaths(POSTS_PATH, relativePath);
          return `https://raw.githubusercontent.com/${repo}/${branch}/${fullPath}`;
        })();
}

/* ── Markdown → BlogPost ────────────────────────────────────────── */

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[▸◇◆●○★☆◀▶]/g, " ")
    .replace(/[^\p{Letter}\p{Number}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
}

function cleanHeadingText(text: string): string {
  return text.replace(/^\s*[▸◇◆●○★☆◀▶]\s*/, "").trim();
}

function inlineText(tokens: ReadonlyArray<Tokens.Generic> | undefined): string {
  return !tokens
    ? ""
    : tokens
        .map((t) => {
          const nested = t.tokens as ReadonlyArray<Tokens.Generic> | undefined;
          return nested && nested.length > 0
            ? inlineText(nested)
            : typeof t.text === "string"
              ? t.text
              : "";
        })
        .join("");
}

const isHeadingToken = (token: Tokens.Generic): token is Tokens.Heading =>
  token.type === "heading" && (token.depth === 2 || token.depth === 3);

function extractHeadings(content: string): Heading[] {
  const tokens = marked.lexer(content) as readonly Tokens.Generic[];
  return tokens.filter(isHeadingToken).map((token) => {
    const plain = inlineText(token.tokens) || token.text;
    return {
      id: slugifyHeading(plain),
      text: cleanHeadingText(plain),
      level: token.depth,
    };
  });
}

function calculateReadingTime(content: string, locale: BlogLocale): number {
  if (locale === "ja") {
    const chars = content.replace(/\s/g, "").length;
    return Math.max(1, Math.round(chars / 500));
  }
  const words = content.split(/\s+/).filter((w) => w.length > 0).length;
  return Math.max(1, Math.round(words / 200));
}

function parsePost(filename: string, raw: string): BlogPost | undefined {
  const parsed = localeAndSlugFromFilename(filename);
  return parsed
    ? (() => {
        const { data, content } = matter(raw);
        const fm = data as PostFrontmatter;
        return fm.title
          ? {
              slug: fm.slug ?? parsed.slug,
              locale: parsed.locale,
              date: fm.date ?? "",
              category: fm.category ?? "",
              secondaryCategories:
                fm.secondary_categories && fm.secondary_categories.length > 0
                  ? fm.secondary_categories
                  : undefined,
              section: fm.section || defaultSectionByCategory[fm.category || ""] || "Essays",
              title: fm.title,
              ogTitle: fm.ogTitle || undefined,
              abstract: fm.abstract ?? "",
              body: marked.parse(content, { async: false }),
              categoryColor:
                fm.categoryColor || categoryColorByCategory[fm.category || ""] || "#000",
              cover: fm.cover ? resolveCoverUrl(fm.cover) : undefined,
              audience:
                fm.audience === "business" || fm.audience === "technical" ? fm.audience : undefined,
              industries: fm.industries && fm.industries.length > 0 ? fm.industries : undefined,
              coverPhoto: fm.coverPhoto || undefined,
              coverLines: fm.coverLines && fm.coverLines.length > 0 ? fm.coverLines : undefined,
              tags: fm.tags && fm.tags.length > 0 ? fm.tags : undefined,
              solution: typeof fm.solution === "string" && fm.solution ? fm.solution : undefined,
              relatedLinks:
                fm.relatedLinks && fm.relatedLinks.length > 0 ? fm.relatedLinks : undefined,
              headings: extractHeadings(content),
              readingTime: calculateReadingTime(content, parsed.locale),
              ...(fm.draft === true
                ? {
                    draft: true,
                    rawForFactCheck: {
                      title: String(fm.title ?? ""),
                      abstract: String(fm.abstract ?? ""),
                      body: content,
                    },
                  }
                : {}),
              ...(blogFactCheckOf(fm.factCheck) ? { factCheck: blogFactCheckOf(fm.factCheck) } : {}),
            }
          : undefined;
      })()
    : undefined;
}

/* ── Cached loader (shared across callers within one build) ────── */

const loadPosts = (() => {
  const cache: { current?: Promise<ReadonlyArray<BlogPost>> } = {};
  return (): Promise<ReadonlyArray<BlogPost>> =>
    cache.current
      ? cache.current
      : (cache.current = (async () => {
          const highlighter = await createHighlighter({
            themes: [BLOG_CODE_THEME],
            langs: [...BLOG_CODE_LANGS],
          });
          marked.use({
            renderer: {
              code({ text, lang }: Tokens.Code) {
                const safeText: string = text;
                const safeLang: string = lang ?? "text";
                const tryHighlight = (): string =>
                  highlighter.codeToHtml(safeText, {
                    lang: safeLang,
                    theme: BLOG_CODE_THEME.name,
                  });
                return tryHighlight() || `<pre><code>${escapeCodeHtml(safeText)}</code></pre>`;
              },
              heading({ tokens, depth, text }: Tokens.Heading) {
                const inner = marked.parseInline(tokens.map((t) => t.raw).join("")) as string;
                const id = slugifyHeading(text);
                const depthStr = String(depth);
                return `<h${depthStr} id="${id}">${inner}</h${depthStr}>\n`;
              },
            },
          });
          const entries = await fetchMarkdownEntries();
          return entries
            .map((e) => parsePost(e.name, e.content))
            .filter((p): p is BlogPost => p !== undefined)
            /* 下書きは本番に出さない（一覧・記事・RSS・関連・OG のすべてがここを通る）。 */
            .filter((p) => showDrafts || !p.draft)
            .toSorted(byDateDesc);
        })());
})();

/* ── Public API (async) ─────────────────────────────────────────── */

export async function getBlogSections(locale: BlogLocale): Promise<ReadonlyArray<BlogSection>> {
  const posts = (await loadPosts()).filter((p) => p.locale === locale);
  const grouped = posts.reduce<Record<string, BlogPost[]>>(
    (acc, post) => ({
      ...acc,
      [post.section]: [...(acc[post.section] ?? []), post],
    }),
    {},
  );

  const entries = Object.entries(grouped);
  const filtered = entries.filter((s) => s[1].length > 0);
  const mapped = filtered.map(([section, sectionPosts]) => ({ section, posts: sectionPosts }));
  const sorted = mapped.slice().sort((a, b) => {
    const aIdx = SECTION_ORDER.indexOf(a.section);
    const bIdx = SECTION_ORDER.indexOf(b.section);
    return aIdx === -1 && bIdx === -1 ? 0 : aIdx === -1 ? 1 : bIdx === -1 ? -1 : aIdx - bIdx;
  });
  return sorted;
}

export async function getAllPosts(locale: BlogLocale): Promise<ReadonlyArray<BlogPost>> {
  const posts = await loadPosts();
  return posts.filter((p) => p.locale === locale);
}

export async function getPostBySlug(
  slug: string,
  locale: BlogLocale,
): Promise<BlogPost | undefined> {
  const posts = await loadPosts();
  return posts.find((p) => p.slug === slug && p.locale === locale);
}

export interface PostNavigation {
  readonly prev?: BlogPost;
  readonly next?: BlogPost;
}

export async function getPostNavigation(slug: string, locale: BlogLocale): Promise<PostNavigation> {
  const posts = (await loadPosts()).filter((p) => p.locale === locale);
  const currentIndex = posts.findIndex((p) => p.slug === slug);

  return currentIndex === -1
    ? {}
    : {
        prev: currentIndex < posts.length - 1 ? posts[currentIndex + 1] : undefined,
        next: currentIndex > 0 ? posts[currentIndex - 1] : undefined,
      };
}

export async function getRelatedPosts(
  slug: string,
  locale: BlogLocale,
  limit: number = 5,
): Promise<ReadonlyArray<BlogPost>> {
  const posts = (await loadPosts()).filter((p) => p.locale === locale);
  const currentPost = posts.find((p) => p.slug === slug);

  if (!currentPost) return [];
  /* 2026-12-19 回遊：同じタグの数を先に見て、次に同じ分野。どちらも無い記事は出さない。
     同点は posts の並び（新しい順）のまま。 */
  const tags = new Set(currentPost.tags ?? []);
  const score = (p: BlogPost): number =>
    (p.tags ?? []).filter((t) => tags.has(t)).length * 3 +
    (currentPost.category && p.category === currentPost.category ? 1 : 0);
  return posts
    .filter((p) => p.slug !== slug)
    .map((p, i) => ({ p, i, s: score(p) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || x.i - y.i)
    .slice(0, limit)
    .map((x) => x.p);
}
