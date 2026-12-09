# Motion

English ・ [日本語](motion.ja.md)

Motion is used only to show that a state has changed. Nothing moves for decoration.

## Rules

- **The dashboard moves only when something happens.** A press, a switch, a result. The only thing that keeps moving on its own is the live dot.
- **Site illustrations may loop slowly.** Illustrations that show what is being verified (WHY LEMMA and the like) run one cycle per `dur-scene` (16 seconds): parts appear in order, then hold for a long time. Fast loops look cheap.
- **Keep the dashboard short.** Feedback is `dur-fast` (120ms), switches are `dur-base` (200ms). A long motion (`dur-slow`, 420ms) is allowed once per screen.
- **The site is slow and weighty.** Markers take `dur-marker` (1.1s), card lift takes `dur-hover` (0.5s), eased with `ease-slow`.
- **No bounce.** No overshoot-and-return. Start slightly small and settle quietly at full size.
- **Fade out, too.** At the seam of a loop, things fade rather than vanish.
- **Never shake a stopped result.** "Stopped" is told with color, mark and words. Shaking it like a warning looks like a malfunction.
- **Stagger only when order means something.** Steps light up in their real order, `dur-step` (110ms) apart. No decorative stagger on card lists.
- **Respect reduced motion.** With `prefers-reduced-motion: reduce`, stop the motion and show the result at once. Keep the glow and color.

## Patterns

| Pattern | Where | Duration and easing |
| --- | --- | --- |
| MotionRun | From run to result: steps light up in order, then the result mark appears | `dur-step` each → `dur-slow`, `ease-out` |
| MotionMarker | The lime heading marker draws in from the left, once, as a site section enters the screen | `dur-marker`, `ease-slow` |
| MotionPulse | The slow pulse of the live dot | `dur-pulse`, `ease-linear` |
| MotionLift | A card lifts 4px on hover with a deeper shadow; a button sinks when pressed | `dur-hover`, `ease-slow` / `dur-fast` |
| MotionScene | A site illustration appears in order and holds, looping | `dur-scene`, `ease-slow` |

## Product page exception

The Cyber product page may use silver light, sections rising in, and staggered cards (see "Embedded product (Cyber)" in the README). Counting up, shaking and blinking red, listed below, are not done on Cyber either.

## Never

- Fading the whole screen in when it opens
- Counting numbers up from 0 (proof counts show the correct value from the start)
- Parallax, light that keeps moving in the background, flowing gradients
- Marks that bounce in, offset color blocks sliding out
- Shaking a stopped result, blinking red
