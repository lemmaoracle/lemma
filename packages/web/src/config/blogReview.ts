/**
 * ブログの下書きの「問題なし／修正したい」の送り先（2026-12-18 CLUBS の回覧にそろえる）。
 *
 * Brief（config/briefReview.ts）と同じく、記事のボタンは CLUBS の受け口へ飛び、名前つきで
 * 保存して記事に戻る。ブログの声は CLUBS の回覧の1枚（prerelease の /blog/drafts）に並ぶので、
 * 受け口も prerelease。下書きの記事（prerelease・手元）にだけ出る（data/blog.ts）。
 */
export const BLOG_REVIEW_URL = "https://prerelease.clubs.place/review/lemma-blog";
