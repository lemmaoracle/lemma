import { execFile } from "node:child_process";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export interface PostsRepoConfig {
  /** "owner/repo" */
  readonly repo: string;
  /** branch to check out (default "main" at the call site) */
  readonly branch: string;
  /** subdirectory inside the repo ("" = repo root) */
  readonly path: string;
  /** PAT for private repos (optional) */
  readonly token?: string;
}

export interface RepoFile {
  readonly name: string;
  /** Repo-relative path, useful for nested directories (use-cases/<dir>/<file>). */
  readonly path: string;
  readonly content: string;
}

/**
 * Shallow-clone a Git repository into a throwaway directory at build time.
 *
 * The Cloudflare Pages builder intermittently loses its connection to
 * `api.github.com` (10s connect timeout), and every GitHub Contents API call
 * was a build-time HTTP round trip. A `git clone --depth=1` pulls the whole
 * tree in one git operation over a different protocol and avoids the N+1
 * request pattern of the Contents API (one listing + one fetch per file).
 *
 * Throws on failure; callers decide whether to fall back to an empty list.
 * The token, when given, is embedded in an `x-access-token` HTTPS remote URL.
 * That URL is visible only to this build process (the remote is a throwaway
 * clone in `/tmp`), which is no broader exposure than the previous fetch-based
 * `Authorization` header. Public repos need no token.
 *
 * The temp directory is removed by the caller (see {@link removeTempRepo});
 * a failed clone is cleaned up here. This only runs at build time on a
 * disposable environment, so a missed cleanup after a crash is harmless.
 */
export const cloneRepoToTemp = async (
  config: PostsRepoConfig,
): Promise<{ readonly dir: string }> => {
  const dir = await mkdtemp(join(tmpdir(), "lemma-posts-"));
  const auth = config.token ? `x-access-token:${config.token}@` : "";
  const url = `https://${auth}github.com/${config.repo}.git`;
  const args = ["clone", "--depth=1", "--single-branch", `--branch=${config.branch}`, url, dir];
  const options = { timeout: 120_000, env: { ...process.env, GIT_TERMINAL_PROMPT: "0" } };
  // git echoes the remote URL in its output (message, stdout, stderr), which
  // carries the token. Scrub every field so a clone failure never writes the
  // credential to the build log, including if a caller forwards the error.
  const scrub = (text: string): string =>
    auth ? text.replaceAll(auth, "x-access-token:***@") : text;
  const scrubError = (error: unknown): Error => {
    const base = error instanceof Error ? error : new Error(String(error));
    const detail = error as { stdout?: unknown; stderr?: unknown };
    return Object.assign(base, {
      message: scrub(base.message),
      stdout: typeof detail.stdout === "string" ? scrub(detail.stdout) : detail.stdout,
      stderr: typeof detail.stderr === "string" ? scrub(detail.stderr) : detail.stderr,
    });
  };
  return execFileAsync("git", args, options).then(
    () => ({ dir }),
    (error: unknown) =>
      rm(dir, { recursive: true, force: true }).then(() => Promise.reject(scrubError(error))),
  );
};

/** Read every `.md` file (non-recursive) in `dir` into memory. */
export const readMarkdownFiles = async (dir: string): Promise<ReadonlyArray<RepoFile>> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const files = await Promise.all(
    entries
      .filter((e) => e.isFile() && e.name.endsWith(".md"))
      .map(async (e) => ({
        name: e.name,
        path: e.name,
        content: await readFile(join(dir, e.name), "utf8"),
      })),
  );
  return files;
};

/**
 * Read every `.md` file under each immediate subdirectory of `dir`, one
 * bundle per subdirectory. Empty subdirectories are omitted. Files that are
 * not `.md` (covers, images) and directories with no `.md` files are skipped.
 */
export const readMarkdownDirs = async (
  dir: string,
): Promise<ReadonlyArray<{ readonly name: string; readonly files: ReadonlyArray<RepoFile> }>> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const bundle = async (name: string) => {
    const sub = join(dir, name);
    const files = (await readdir(sub, { withFileTypes: true }))
      .filter((e) => e.isFile() && e.name.endsWith(".md"))
      .map((e) => e.name);
    const contents = await Promise.all(
      files.map(async (file) => ({
        name: file,
        path: `${name}/${file}`,
        content: await readFile(join(sub, file), "utf8"),
      })),
    );
    return { name, files: contents };
  };
  const subdirs = entries.filter((e) => e.isDirectory()).map((e) => e.name);
  const bundles = await Promise.all(subdirs.map(bundle));
  return bundles.filter((b) => b.files.length > 0);
};

/** Remove a clone created by {@link cloneRepoToTemp}. Best-effort. */
export const removeTempRepo = async (dir: string): Promise<void> => {
  await rm(dir, { recursive: true, force: true });
};
