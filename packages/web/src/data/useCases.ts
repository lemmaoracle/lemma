/**
 * Use Cases data layer.
 * Fetches Use Case content from GitHub repository at build time.
 * Mirrors the blog.ts pattern for consistency.
 *
 * Environment variables:
 *   LEMMA_POSTS_REPO   — "owner/repo" (e.g. "lemmaoracle/posts")
 *   LEMMA_POSTS_BRANCH — branch to read from (default: "main")
 *   LEMMA_POSTS_PATH   — subdirectory inside the repo (default: root)
 *   LEMMA_GH_TOKEN     — PAT for private repos / higher rate limits (optional)
 */

import matter from "gray-matter";
import { marked } from "marked";
import type { Tokens } from "marked";
import { join } from "node:path";
import { cloneRepoToTemp, readMarkdownDirs, removeTempRepo } from "../lib/postsRepo";

export type BlogLocale = "en" | "ja";

export interface Heading {
  readonly id: string;
  readonly text: string;
  readonly level: number;
}

export interface UseCaseSection {
  readonly key: string;
  readonly rawKey: string;
  readonly title: string;
  readonly body: string;
  readonly headings: ReadonlyArray<Heading>;
}

export interface UseCaseScene {
  readonly title: string;
  readonly text: string;
}

export interface UseCase {
  readonly slug: string;
  readonly locale: BlogLocale;
  readonly title: string;
  readonly thesis: string;
  readonly abstract: string;
  readonly cardSummary: string;
  readonly pillar: string;
  readonly industries: ReadonlyArray<string>;
  readonly targetVerticals: ReadonlyArray<string>;
  readonly relatedUseCases: ReadonlyArray<string>;
  readonly cover?: string;
  readonly tags?: ReadonlyArray<string>;
  /** 同じ形で使える、ほかの場面。無ければ空。 */
  readonly scenes: ReadonlyArray<UseCaseScene>;
  readonly sections: ReadonlyArray<UseCaseSection>;
  readonly readingTime: number;
  /** ISO 8601 (YYYY-MM-DD)。posts 側 README の frontmatter 由来。 */
  readonly published?: string;
  /** ISO 8601 (YYYY-MM-DD)。同上。 */
  readonly updated?: string;
}

/* ── Config ─────────────────────────────────────────────────────── */

const POSTS_REPO = import.meta.env.LEMMA_POSTS_REPO || "";
const POSTS_BRANCH = import.meta.env.LEMMA_POSTS_BRANCH || "main";
const POSTS_PATH = import.meta.env.LEMMA_POSTS_PATH || "";
const GH_TOKEN = import.meta.env.LEMMA_GH_TOKEN || "";

const SECTION_ORDER: ReadonlyArray<string> = [
  "01-problem",
  "02-scenario",
  "03-architecture",
  "04-proof",
  "05-related",
  "scenario",
  "architecture",
  "proof-points",
  "cross-case",
];

const EXCLUDED_SECTIONS: ReadonlySet<string> = new Set(["pitch-deck"]);

const NUMERIC_PREFIX = /^(\d+)-/;

function sectionSortKey(key: string, rawKey: string): { order: number; rest: string } {
  // Try raw key first (with numeric prefix like "01-problem")
  const rawMatch = rawKey.match(NUMERIC_PREFIX);
  if (rawMatch) {
    return { order: parseInt(rawMatch[1], 10), rest: rawKey.replace(NUMERIC_PREFIX, "") };
  }
  // Fallback: legacy keys without numeric prefix
  const idx = SECTION_ORDER.indexOf(key);
  return { order: idx >= 0 ? idx + 100 : 200, rest: key };
}

/* ── Internal types ─────────────────────────────────────────────── */

interface UseCaseFrontmatter {
  readonly title?: string;
  readonly thesis?: string;
  readonly abstract?: string;
  readonly cardSummary?: string;
  readonly pillar?: string;
  readonly industries?: ReadonlyArray<string>;
  readonly targetVerticals?: ReadonlyArray<string>;
  readonly relatedUseCases?: ReadonlyArray<string>;
  readonly cover?: string;
  readonly tags?: ReadonlyArray<string>;
  readonly scenes?: ReadonlyArray<UseCaseScene>;
  // YAML の裸の日付は gray-matter が Date にして返す。文字列で書かれる
  // こともあるので両方受ける。
  readonly published?: string | Date;
  readonly updated?: string | Date;
}

/* ── Posts repo fetching (git clone at build time) ─────────────── */

interface UseCaseDir {
  readonly name: string;
  readonly files: ReadonlyArray<{ readonly name: string; readonly content: string }>;
}

/**
 * Shallow-clone the posts repo once and read `use-cases/<dir>/<file>.md`
 * for every use-case directory. Replaces the previous Contents-API fetch,
 * which failed the whole build when `api.github.com` timed out connecting
 * (`Connect Timeout Error`, 10s) inside the Pages builder.
 *
 * Failure is fatal here as before: use-case pages are a core part of the
 * site, so an empty list would silently drop real routes rather than a
 * merely-hideable surface like the blog. A clone failure rejects here and
 * fails the build with the git error in the log, pointing at the network.
 */
const fetchUseCaseDirectories = (): Promise<ReadonlyArray<UseCaseDir>> => {
  if (!POSTS_REPO) {
    console.warn("[useCases] LEMMA_POSTS_REPO is not set — returning empty list.");
    return Promise.resolve([]);
  }

  const useCasesPath = POSTS_PATH ? `${POSTS_PATH}/use-cases` : "use-cases";

  return cloneRepoToTemp({
    repo: POSTS_REPO,
    branch: POSTS_BRANCH,
    path: useCasesPath,
    token: GH_TOKEN || undefined,
  }).then(({ dir }) =>
    readMarkdownDirs(join(dir, useCasesPath)).finally(() => removeTempRepo(dir)),
  );
};

/* ── Markdown utilities ─────────────────────────────────────────── */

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

function extractHeadings(content: string): Heading[] {
  const tokens = marked.lexer(content) as readonly Tokens.Generic[];
  return tokens
    .filter(
      (token): token is Tokens.Heading =>
        token.type === "heading" && (token.depth === 2 || token.depth === 3),
    )
    .map((token) => ({
      id: slugifyHeading(token.text),
      text: cleanHeadingText(token.text),
      level: token.depth,
    }));
}

function calculateReadingTime(content: string, locale: BlogLocale): number {
  if (locale === "ja") {
    const chars = content.replace(/\s/g, "").length;
    return Math.max(1, Math.round(chars / 500));
  }
  const words = content.split(/\s+/).filter((w) => w.length > 0).length;
  return Math.max(1, Math.round(words / 200));
}

/* ── Parse Use Case ─────────────────────────────────────────────── */

function extractTitleFromContent(content: string): string | undefined {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].trim() : undefined;
}

/**
 * frontmatter の日付を `YYYY-MM-DD` に揃える。
 *
 * YAML の裸の日付（`published: 2026-05-07`）は gray-matter が Date にして
 * 返し、クォートで括られていれば文字列のまま来る。日付として読めない値は
 * 捨てる。構造化データの日付は事実の主張なので、曖昧なものは出さない。
 */
function normalizeDate(value: string | Date | undefined): string | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value.toISOString().slice(0, 10);
  }
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : undefined;
}

function parseUseCaseForLocale(dir: UseCaseDir, locale: BlogLocale): UseCase | undefined {
  const readmeSuffix = locale === "ja" ? ".ja.md" : ".en.md";
  const readmeFile =
    dir.files.find((f) => f.name === `README${readmeSuffix}`) ??
    dir.files.find((f) => f.name === `index${readmeSuffix}`) ??
    (locale === "en"
      ? dir.files.find((f) => f.name === "README.md" || f.name === "index.md")
      : undefined);
  if (!readmeFile) return undefined;

  const { data, content } = matter(readmeFile.content);
  const fm = data as UseCaseFrontmatter;

  const title = fm.title ?? extractTitleFromContent(readmeFile.content);
  if (!title) return undefined;

  // Parse sections for this locale
  const sectionFiles = dir.files.filter((f) => {
    if (f.name === "README.md" || f.name === "index.md") return false;
    if (f.name === "README.ja.md" || f.name === "README.en.md") return false;
    if (f.name === "index.ja.md" || f.name === "index.en.md") return false;
    // Exclude pitch-deck (moved to CTA)
    const baseName = f.name
      .replace(/\.(en|ja)\.md$/, "")
      .replace(/\.md$/, "")
      .replace(NUMERIC_PREFIX, "");
    if (EXCLUDED_SECTIONS.has(baseName)) return false;
    return locale === "ja"
      ? f.name.endsWith(".ja.md")
      : f.name.endsWith(".en.md") || (!f.name.endsWith(".ja.md") && f.name.endsWith(".md"));
  });

  const sections: UseCaseSection[] = sectionFiles
    .map((file): UseCaseSection | undefined => {
      const { data: sectionData, content: sectionContent } = matter(file.content);
      const rawKey = file.name.replace(/\.(en|ja)\.md$/, "").replace(/\.md$/, "");
      // Strip numeric prefix for key (01-problem → problem)
      const key = rawKey.replace(NUMERIC_PREFIX, "");
      // Use frontmatter title if present, otherwise derive from key
      const fmTitle = (sectionData as { readonly title?: string }).title;
      const title =
        fmTitle ??
        key
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");

      return {
        key,
        rawKey,
        title,
        body: marked.parse(sectionContent, { async: false }),
        headings: extractHeadings(sectionContent),
      };
    })
    .filter((s): s is UseCaseSection => s !== undefined)
    .sort((a, b) => {
      const aSort = sectionSortKey(a.key, a.rawKey);
      const bSort = sectionSortKey(b.key, b.rawKey);
      return aSort.order !== bSort.order
        ? aSort.order - bSort.order
        : aSort.rest.localeCompare(bSort.rest);
    });

  const totalContent = content + sectionFiles.map((f) => matter(f.content).content).join("\n");

  return {
    slug: dir.name,
    locale,
    title,
    thesis: fm.thesis ?? "",
    abstract: fm.abstract ?? "",
    cardSummary: fm.cardSummary ?? fm.thesis ?? "",
    pillar: fm.pillar ?? "verifiable-origin",
    industries: fm.industries ?? [],
    targetVerticals: fm.targetVerticals ?? [],
    relatedUseCases: fm.relatedUseCases ?? [],
    cover: fm.cover,
    tags: fm.tags && fm.tags.length > 0 ? fm.tags : undefined,
    scenes: fm.scenes ?? [],
    sections,
    readingTime: calculateReadingTime(totalContent, locale),
    published: normalizeDate(fm.published),
    updated: normalizeDate(fm.updated),
  };
}

/* ── Cached loader ───────────────────────────────────────────────── */

const loadUseCases = (() => {
  const cache: { current?: Promise<ReadonlyArray<UseCase>> } = {};
  return (): Promise<ReadonlyArray<UseCase>> =>
    cache.current
      ? cache.current
      : (cache.current = (async () => {
          const dirs = await fetchUseCaseDirectories();
          const locales: ReadonlyArray<BlogLocale> = ["en", "ja"];
          return dirs.flatMap((dir) =>
            locales
              .map((locale) => parseUseCaseForLocale(dir, locale))
              .filter((u): u is UseCase => u !== undefined),
          );
        })());
})();

/* ── Public API ─────────────────────────────────────────────────── */

export async function getAllUseCases(locale?: BlogLocale): Promise<ReadonlyArray<UseCase>> {
  const all = await loadUseCases();
  return locale ? all.filter((u) => u.locale === locale) : all;
}

export async function getUseCaseBySlug(
  slug: string,
  locale: BlogLocale = "en",
): Promise<UseCase | undefined> {
  const useCases = await loadUseCases();
  return useCases.find((u) => u.slug === slug && u.locale === locale);
}

export async function getUseCasesByPillar(
  pillarSlug: string,
  locale: BlogLocale = "en",
): Promise<ReadonlyArray<UseCase>> {
  const useCases = await loadUseCases();
  return useCases.filter((u) => u.pillar === pillarSlug && u.locale === locale);
}

export async function getUseCasesBySlugs(
  slugs: ReadonlyArray<string>,
  locale: BlogLocale = "en",
): Promise<ReadonlyArray<UseCase>> {
  const useCases = await loadUseCases();
  const filtered = useCases.filter((u) => slugs.includes(u.slug) && u.locale === locale);
  // Preserve the order of the input slugs array
  return slugs
    .map((slug) => filtered.find((u) => u.slug === slug))
    .filter((u): u is UseCase => u !== undefined);
}
