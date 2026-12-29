# fp-lint-cleanup — Scheduled Trigger Prompt Template (lemma)

Use inside a Cloud Agent **scheduled trigger** configured for the
`lemmaoracle/lemma` repository. The skill file lives in this repository, so
re-deploying the trigger config is not needed when the skill changes.

## Prompt

```
You are running the scheduled daily FP lint and type-check cleanup for this
repository (lemmaoracle/lemma).

1. Read `docs/agents/fp-lint-cleanup.md` (the "lemma" variant) and follow its
   steps strictly: pre-flight & sync, audit lint/type errors and ignore
   comments, process at most 20 items in priority order, refactor to
   functional style or defer, verify, then commit and open an English PR if
   there are changes.

2. Constraints to respect (do not override):
   - Never modify eslint.config.*, .eslintrc*, tsconfig*.json, or any lint /
     compiler config.
   - Never edit generated or synced files (wasm declarations,
     dist/, packages/contracts generated artifacts).
   - Preserve public APIs and observable behavior.
   - English only for branches, commits, PRs, and code comments.

3. If this repository has zero actionable items (no lint/type errors and no
   removable ignore comments), do NOT open a branch or PR. Report that the
   repository is clean and stop.

4. Report in your final response: per-category item counts (errors fixed,
   ignore comments removed, errors deferred) and the opened PR URL(s), or
   "clean" if nothing changed.
```

## Notes

- Activation: **Scheduled** (cron), e.g. daily. Timezone configurable in the
  trigger (default UTC).
- Model: leave default or set a reasoning effort if desired.
- The skill file (`docs/agents/fp-lint-cleanup.md`) is versioned with the
  repository — update it via a normal PR.