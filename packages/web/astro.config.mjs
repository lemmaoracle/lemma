import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { rehypeBriefSectionNumber } from "./src/lib/rehype-brief-section-number.mjs";
import { stripHtmlComments } from "./src/lib/strip-html-comments.mjs";
import checkInternalLinks from "./src/lib/check-internal-links.mjs";
import checkBriefCondition from "./src/lib/check-brief-condition.mjs";

export default defineConfig({
  site: "https://lemma.frame00.com",
  base: "/",
  output: "static",
  i18n: {
    locales: ["en", "ja"],
    defaultLocale: "en",
    routing: { prefixDefaultLocale: false },
  },
  integrations: [
    checkBriefCondition(),
    react(),
    sitemap({
      i18n: { defaultLocale: "en", locales: { en: "en-US", ja: "ja-JP" } },
      filter: (page) =>
        !page.includes("/thank-you/") &&
        !page.includes("/pillars/agent-trust-chain/") &&
        // 社内プレビュー面（noindex）。sitemap には収載しない。
        !page.includes("/preview/") &&
        // Cyber の確認内容の見本（noindex）。
        !page.includes("/cyber/verify/"),
    }),
    // 開発者コメントを出力 HTML から落とす。生成AI・スクレイパの本文抽出に
    // 実装メモが混ざるのを防ぐ（src 側のコメントはそのまま残せる）。
    stripHtmlComments(),
    // 内部リンクが 308 転送や 404 にならないことを出力側で保証する。
    // テンプレート由来はビルドを落とす。記事本文（posts リポジトリ）は警告。
    checkInternalLinks(),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    rehypePlugins: [rehypeBriefSectionNumber],
    shikiConfig: {
      theme: "github-dark",
    },
  },
});
