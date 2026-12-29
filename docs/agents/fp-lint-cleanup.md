# Lemma FP Lint / Type-Check Cleanup

Maintain strict Functional Programming compliance across the **lemma monorepo**
(workspace root is the repository root) by resolving lint/type-check errors and
eliminating suppression comments incrementally.

This skill supports both scheduled automation runs (Cloud Agent triggers) and
on-demand requests to clean up lint/type errors and suppression comments in
this repository.

## Non-Negotiable Constraints

1. **Do NOT modify lint or compiler configs**: Never edit `eslint.config.*`,
   `.eslintrc*`, `tsconfig*.json`, or relax any ESLint/TypeScript rule.
2. **Do NOT edit generated or synced files**: Never manually edit
   generated `wasm-bindgen` declarations (e.g.
   `packages/transform/src/wasm/*.d.ts`), `packages/contracts/**` generated
   artifacts, or build outputs under `dist/`.
3. **Preserve public APIs and behavior**: Follow minimal-change principles
   (`docs/architecture/design-principles.md`). Keep refactors internal; do not
   widen visibility or change observable behavior.
4. **Hard cap of 20 items per run**: Process at most **20 items** in this
   repository per run (active errors fixed + ignore comments removed + errors
   deferred with a new ignore comment).
5. **Defer unresolvable errors**: If an active error cannot be resolved cleanly
   without risky refactoring or public API changes, add a narrowly scoped
   inline ignore comment tagged `TODO(fp-cleanup): <reason>` to defer it to a
   future cycle.
6. **English only for Git & PRs**: Write all branch names, commit messages,
   code comments, PR titles, and PR bodies in English.

## Step 1: Pre-Flight & Sync

1. Read `docs/architecture/fp.md` (and `docs/architecture/design-principles.md`).
2. Ensure you start from the latest `main`:
   ```bash
   git fetch origin
   git checkout main
   git pull --ff-only origin main
   ```
3. Check for open cleanup PRs to avoid merge conflicts with previous runs:
   ```bash
   gh pr list --state open --search "chore/fp-lint-cleanup in:head" --json number,headRefName,files
   ```
   Record any file paths already modified in open cleanup PRs and avoid touching
   those files unless necessary to fix a blocking build error.
4. Ensure dependencies are installed if `node_modules` is absent:
   ```bash
   pnpm install --frozen-lockfile
   ```

> Running in a Cloud Agent container: the repository root is the container's
> checkout directory. Use relative paths from the repository root — do not
> rely on any absolute path (e.g. `/home/...`).

## Step 2: Audit Errors & Ignore Comments

### Run Lint & Type-Check

```bash
pnpm lint
pnpm type-check
```

### Scan Existing Ignore Comments

Search for active suppression directives in non-exempt source files:

```bash
rg -n "(//|/\*)\s*(eslint-disable|@ts-ignore|@ts-expect-error|@ts-nocheck)" \
  packages \
  --glob '!**/*.test.ts' --glob '!**/*.spec.ts' \
  --glob '!packages/contracts/**' \
  --glob '!**/wasm/*.d.ts' --glob '!**/dist/**' --glob '!**/node_modules/**'
```

Exclude matches that are plain JSDoc/prose mentions rather than active
directives.

## Step 3: Select Up to 20 Items

Allocate a budget of **at most 20 items** in strict priority order:

1. **Priority 1 — Active lint / type-check errors**: Any failing `pnpm lint` or
   `pnpm type-check` errors.
2. **Priority 2 — Untagged ignore comments**: Active suppression directives
   without `TODO(fp-cleanup)` in non-exempt files (prioritize cleanly
   refactorable FP violations such as `functional/no-conditional-statements`,
   `functional/no-try-statements`, `functional/no-let`,
   `functional/no-loop-statements`, `functional/functional-parameters`,
   `functional/no-expression-statements`, and `@typescript-eslint/*`).
3. **Priority 3 — Previously deferred items**: Directives tagged
   `TODO(fp-cleanup)` only if Priority 1 and 2 leave remaining budget.

Skip files currently modified by an open `chore/fp-lint-cleanup-*` PR. Group
edits by file so diffs stay cohesive and reviewable.

If zero actionable items exist, skip creating a branch or PR and report the
repository is clean.

## Step 4: Refactor to Functional Style (or Defer)

Apply idiomatic FP patterns from `docs/architecture/fp.md`:

- **Branching**: Replace `if` / `switch` with `R.cond`, `R.ifElse`, `R.when`,
  `R.unless`, or ternary expressions.
- **Variables & Loops**: Replace `let` / `for` / `while` with `const` and
  `R.map`, `R.filter`, `R.reduce`, or immutable array methods.
- **Immutability**: Use `Readonly<>`, `ReadonlyArray<>`, spread syntax,
  `R.assoc`, `R.dissoc`, `R.evolve`.
- **Error handling**: Replace sync `try`/`catch` with `R.tryCatch`; use
  `Promise.reject(new Error(...))` / `.then` / `.catch` for async flows.
- **Boundary effects**: Keep unavoidable I/O (fetch, D1, KV, Queue, crypto)
  isolated at boundary functions.
- **Removing ignore comments**: Only remove a directive after refactoring the
  underlying code so that both lint and type-check pass cleanly without it.

### Deferral Procedure

If an active error cannot be resolved cleanly within this cycle:

- Add a single-line, narrowly scoped suppression on the exact offending line:
  - ESLint: `// eslint-disable-next-line <rule-id> -- TODO(fp-cleanup): <concise reason>`
  - TypeScript: `// @ts-expect-error -- TODO(fp-cleanup): <concise reason>`
- Count the deferred error toward the 20-item cap and list it under
  **Deferred Items** in the PR body.

## Step 5: Verify

1. Confirm no forbidden files were touched:
   ```bash
   git status --short
   ```
   Verify zero edits to `eslint.config.*`, `.eslintrc*`, `tsconfig*.json`, or
   generated artifacts listed in the constraints.
2. Re-run all lint and type-check commands from Step 2 and confirm they pass
   with zero new errors.
3. Run tests for modified packages (or full `pnpm test` where practical) and
   confirm all tests pass.
4. Check formatting on modified files (`pnpm exec prettier --check <files>`)
   and format only the modified files if needed.

## Step 6: Commit & Open an English PR

If there are verified changes:

1. Create a dated branch from `main`:
   ```bash
   git checkout -b chore/fp-lint-cleanup-$(date -u +%Y-%m-%d)
   ```
   (If the branch already exists on origin, append `-2`, `-3`, etc.)
2. Stage only the intended files and commit in English:
   ```bash
   git commit -m "chore(fp): resolve lint/type errors and remove ignore comments"
   ```
3. Push the branch and open a PR in **English** with `gh pr create`:
   - **Title**: `chore(fp): daily lint & type-check cleanup (YYYY-MM-DD)`
   - **Body**:
     ```markdown
     ## Summary
     Daily Functional Programming lint/type-check and ignore-comment cleanup
     (<= 20 items processed in this repository).

     ## Changes
     - **Lint / type-check errors fixed**: <count>
     - **Ignore comments removed**: <count>
     - **Errors deferred**: <count>

     ### Details
     - `<path>`: <brief summary of FP refactor / rule resolved>

     ## Deferred Items
     - None (or list `<path>:<line>` — `<rule>` — `<reason>`)

     ## Verification
     - `<command>` — PASS
     ```
4. Report the opened PR URL and per-category item counts in your final
   response. If nothing changed, report that the repository is clean and stop.