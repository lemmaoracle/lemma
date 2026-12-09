# Lemma Design System

English ・ [日本語](README.ja.md)

Verify that something is genuine, or that it meets a condition, without handing over the data. These are the visual and writing rules for Lemma's site, dashboard and documentation. They were settled by comparing the site (top page, comparison pages, product pages) with the dashboard mockups (December 4, 2026; confirmed December 10). Colors and fonts come from the site; how color is used comes from the dashboard.

- `tokens.json` is the source of truth for values (the same values as the `.topx` variables in the site's `top-v47.css`). After editing it, regenerate `tokens.css` with `python3 design-system/make-tokens-css.py`.
- How the site uses buttons, external banners and labels is written in `DESIGN.md` at the repository root.
- Component previews (`components/*/preview.html`) open directly in a browser.
- Motion rules are in [motion.md](motion.md).

## Principles

- **State and action come first.** The dashboard is a place to enter, run and see a result, not a place to read. Keep explanations to one line and send longer ones to the docs.
- **What you press is ink.** On light surfaces, buttons are white text on `ink`, with only arrows and marks in lime. On ink surfaces, buttons turn to ink text on lime (an ink button would disappear).
- **Lime is for fills, markers and marks.** Fills (bands, section grounds), markers (underlines on headings and numbers), and marks (passed, live, on). Use `lime-tint` for light fills.
- **Glow only where it means something.** The live dot, the field being edited, the run button and the result mark glow. Nothing glows for decoration.
- **Dark surfaces only where they mean something.** `panel` is for proof results, code, proof counts, thin name bands, and the hero of product pages. The top page hero stays light: the entrance is light, the product pages are strong.
- **Lime fills stay flat.** No glow or gradient on `lime`; text on it is `ink`. Lime is the only glow color.
- **Divide surfaces with flat color.** No blurred light washing over the background. Lime, gray and white surfaces are separated by flat color. Glow remains only on result marks, the run button, status dots, and one product illustration per screen on an ink surface.
- **No 3D offsets or heavy borders.** No offset color blocks and no thick ink outlines; they read as comic panels. Lift things only with a hairline (`hair`) and a soft shadow (`lift`).

## Color

| Role | Tokens | Where |
| --- | --- | --- |
| Ground | `surface` `surface-raised` `surface-side` | Page, cards, sidebar |
| Text | `text` `text-soft` `text-muted` | Body, descriptions, labels |
| Lemma color | `lime` | Passed, live, on, the getting-started band |
| Stopped | `stop` | State only, never decoration |
| Dark surface | `panel` `on-panel` | Results, code |

- Never signal passed or stopped by color alone. Always add the words ("Passed" / "Stopped") and a ✓ or ✕.
- `text-faint` is hard to read on white; use it only for placeholders and symbols.
- Never use lime as a text color on light surfaces (it can't be read). For emphasis, use ink text with a lime marker.

## Logo

Use the official wordmark and mark files (locations in `assets/Logos/README.md`). Never rebuild them from type. One color only: ink or white, never lime.

## Type

- Headings use `display` (Space Grotesk with Noto Sans JP), weight 700.
- Body uses `sans` (Noto Sans JP).
- Fingerprints, IDs, amounts, API names and times use `mono` (Space Mono), as do input values.
- Panel subheadings and table headers use `caption` (mono, 11px, wide tracking).

## Writing

- **Say what happens.** Rather than words that promise an outcome, describe what actually happens: "not received", "not shown on this screen".
- Results are two words: "Passed", "Stopped" ("Matched" for a match). Below them, `valid: true` and a one-line reason.
- Buttons say what will happen: "Run", "Match", "Create key".
- Always show "reached the verifier" and "not received" as a pair. Mask values that were not received as ●●●●.
- Environments are "Sandbox" and "Production". Sandbox carries the note "A test environment."
- Describe Lemma as "the foundation for proving information is authentic". When comparing with other measures, name the kind of measure, not a product.
- Mark sample numbers as provisional.

## Components

Ordered along the flow from input to result.

- **Button**: the primary button is `ink`. Only the run button gets a lime mark and glow.
- **Field**: label and input. Values in mono. A lime ring while editing.
- **Toggle**, **Chip**, **StatusDot**: on and live are lime.
- **Verdict**: the result mark and its words.
- **ResultPanel**: a dark surface with the steps and two boxes, received / not received.
- **ApiChain**: tags listing the APIs used, in order.
- **Onboarding**: a lime band shown only to first-time users.
- **NavItem**: a sidebar row.
- **SolutionCard**: the solution card on the site.
- **MotionRun**, **MotionMarker**, **MotionPulse**, **MotionLift**, **MotionScene**: motion patterns ([motion.md](motion.md)).

Component guidelines (`components/*/README.md`) and the token usage notes in `tokens.json` are in Japanese for now.

## Radius

Cards and panels 12px, inputs and buttons 8px, tags fully round: between the sharpness of the site and the tap-friendliness of an app. Site buttons alone are 4px (`radius-xs`).

## Site and dashboard

Color, fonts, logo and writing are shared. The differences:

| | Site | Dashboard |
| --- | --- | --- |
| Lime fills | Case-study band, "Try it now", closing band | Getting-started band, left side of sign-in |
| Heading marker | Yes (once per section) | No |
| Illustration motion | Slow, looping (`dur-scene`) | None |
| Motion after a press | Card lift (`dur-hover`) | Result appears (`dur-slow`) |
| Radius | Cards 12px, buttons 4px (`radius-xs`) | Cards 12px, buttons 8px |
| Product page hero | White text on ink, lime glow behind the illustration | — |

## Embedded product (Cyber)

Cyber is a Lemma product embedded in the customer's own systems. Its product page (`/cyber`) carries its own tone within Lemma. Writing rules are the same as Lemma's; only the look and motion differ.

- **Black, white and silver.** Ink and white grounds, with silver for emphasis (a band of light passing over type and plates). Lime is used only for the primary button, the selected tab, the last step of adoption, and live dots.
- **The name is a large "Cyber", with "by Lemma" beside it.** Keep the Lemma logo at byline size.
- **Point to other products with one line below the closing section.**

On the Cyber product page, motion may go further than Lemma's rules:

- Silver light passes over the heading, silver plates and the primary button (slowly looping on the heading; once, or on hover, on plates and buttons)
- Sections rise in as they enter the screen; cards appear one after another
- The attack scene shows danger with a red glow that fades in and out

Still kept on Cyber:

- Never count numbers up from 0; show the correct value from the start
- Nothing shakes or blinks: not stopped results, not the attack scene
- With `prefers-reduced-motion: reduce`, stop the motion and show everything from the start

## Entry

Developers enter from "Try it now" on the site and sign in with a Seal proof. That sign-in is their first proof. People who would rather not build it themselves are pointed to CLUBS.

## Not yet

- No dark theme yet.
- Components are previews (HTML and CSS), not code components yet.
- No rules for mobile widths yet.
- Of the site's parts, only the solution card is here. The hero, comparison table, closing band and the two-way "Try it now" are still to come.
