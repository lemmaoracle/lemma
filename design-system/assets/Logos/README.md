# ロゴ

サイト（lemma.frame00.com）とダッシュボードで使っている、正式なロゴです。形を作り直したり、文字で組み直したりしません。

- **lemma-wordmark.svg**：ワードマーク（L と、肩に乗った e、mma）。ヘッダーとサイドバーの左上に使います。高さで大きさを決め、幅はなりゆき（縦横比 131:65）。サイドバーでは高さ 34px。
- **lemma-mark.svg**：L と e だけのマーク。ファビコン、狭い場所、パネルの小さな印に使います。

色は1色です。明るい地の上では墨（`ink`）、濃い面の上では白。黄緑で塗りません。まわりに、e の高さぶんの余白を空けます。

ファイルの墨は `#12140e` です。濃い面の上で使うときは、コードの部品（`currentColor` で塗る版）を使うか、白い版を用意します。


ファイルの置き場所：マークはサイトの `packages/web/public/brand/mark-black.svg`、ファビコンは `packages/web/public/favicon.svg`、ワードマークはナビの `packages/web/src/components/NavigationV2.astro` に入っています（このフォルダには写していません）。
