import type { APIRoute } from "astro";
import { USECASE_V48_OG, renderUseCaseV48Og } from "../../../og/marketingImages";

/** ユースケースの子ページ v48（JA）の OG 画像。/og/solutions/<slug>.png */
export const prerender = true;

export function getStaticPaths() {
  return Object.keys(USECASE_V48_OG).map((slug) => ({ params: { slug } }));
}

export const GET: APIRoute = async ({ params }) => {
  const png = await renderUseCaseV48Og(params.slug as string);
  return new Response(new Uint8Array(png), {
    headers: {
      "Content-Type": "image/png",
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
};
