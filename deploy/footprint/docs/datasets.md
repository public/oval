# Research datasets

The external datasets footprint's research reads are kept as packages on footprint's mf forge:
one package per dataset, one version per download (named for its date or upstream version),
each a `PACKAGE.tar.zst` of the files as downloaded plus `PACKAGE.manifest.json` (sources,
licences, size, sha256, what reads it). Files never change once uploaded, every version a
research note uses is pinned so retention keeps it, and mf's backups copy package files off
the forge. Repositories the tasks name are never stored: clone them at the base commit each task
gives.

```sh
scripts/datasets/get swe-rebench-trajectories 2026-12-06 data/   # download, check, unpack
mf package list                                                # every package
mf package list swe-gym-openhands                              # its versions
```

`get` needs `mf` and `tar`, and `zstd` or `fp` on `PATH`: it uses `zstd` when there is one, and
otherwise `fp unpack-zst` (a hidden command, a pure-Rust decoder, for dev images that carry no
zstd; build it with `cargo build --release` and put `target/release` on `PATH`; an `fp` installed before this command existed will print an overview of the file instead).

The `*-text` packages have two versions per download: the JSON lines as downloaded (`VERSION`),
and the same rows as Parquet with zstd (`VERSION-parquet`, about 63% of the gzipped size, 0.8 GB
for all eleven against 1.3 GB). Read the Parquet without loading it all, e.g. with DuckDB:

```sh
scripts/datasets/get bun-text 2026-12-13.3-parquet data/bun
duckdb -c "SELECT state, count(*) FROM 'data/bun/reviews.parquet' GROUP BY 1"
```

| Package | Version | What | Used by |
|---|---|---|---|
| `swe-rebench-trajectories` | 2026-12-06 | Nebius's SWE-rebench leaderboard runs (46 parquet files, 27k runs over 221 Python and multilingual tasks) and their task sets; CC-BY-4.0 | `fp mine tokens` (notes 08, 13) |
| `mini-swe-agent-verified` | 2026-12-06 | mini-swe-agent bash-only runs on SWE-bench Verified (6 entries × 40 runs) and their results | `fp mine shell-eval` (note 06), `fp mine tokens` |
| `swe-gym-openhands` | 2026-12-05 | SWE-Gym's OpenHands trajectories (2,251 runs) and task table | `fp mine trajectories`, `reads`, `context` (notes 01, 07, 09) |
| `swe-bench-verified` | 2026-12-10 | SWE-bench Verified's 500 tasks and the per-task results of 175 published submissions (87,441 rows: resolved, API calls where published); `scripts/swebench-submissions/fetch` | `fp mine tokens` (note 15) |
| `repo-screen` | 2026-12-10 | GitHub API screen of 90 candidate repositories (PR counts, merge rates, reviews, bug labels, agent authors and trailers); `scripts/screen-repos` | choosing projects to mine (note 17) |
| `aidev` | 2026-10-21 | AIDev's pull_request, repository, pr_reviews and pr_commits tables (CC-BY-4.0, arXiv 2602.09185) and footprint's sample of 506 closed agent pull requests with base and patch; `scripts/aidev/fetch` | `fp mine tokens` (note 18) |
| `craft-prs` | 2026-12-10 | Every pull request, issue and comment total of PhotoCraft, Filmcraft, Lightcraft, VectorCraft and SolidCraft (41,673 pull requests, GitHub REST API), fp mine szz per repository, and a 3,000-pull-request sample with outcomes and fp's measures; `scripts/github-prs` | note 19 |
| `beads-prs` | 2026-12-11 | Every pull request, issue and comment total of Beads (5,527 pull requests, GitHub REST API), fp mine szz, and a 1,500-pull-request sample with formal reviews, outcomes and fp's measures; `scripts/github-prs` | note 20 |
| `bun-prs` | 2026-12-11 | Every pull request, issue and comment total of bun (29,407 pull requests, GitHub REST API), fp mine szz, and a 2,000-pull-request sample of its Rust era with outcomes and fp's measures; `scripts/github-prs` | note 21 |
| `aidev-sample` | 2026-12-11 | footprint's AIDev sample redone with merge-commit merges kept: 610 closed agent pull requests (314 merged) with base and patch; replaces the sample inside `aidev` 2026-10-21; `scripts/aidev/fetch` | not yet analysed (note 18 used the old sample) |
| `beads-text` | 2026-12-11, 2026-12-11-parquet | gastownhall/beads's text: 5,527 pull requests, 3,063 issues, 18,702 conversation comments, 650 inline review comments and 5,126 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `filmcraft-text` | 2026-12-11, 2026-12-11-parquet | storytold/filmcraft's text: 3,322 pull requests, 2,655 issues, 13,043 conversation comments, 10,977 inline review comments and 9,490 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `lightcraft-text` | 2026-12-11, 2026-12-11-parquet | storytold/lightcraft's text: 3,291 pull requests, 2,230 issues, 16,903 conversation comments, 13,707 inline review comments and 13,950 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `photocraft-text` | 2026-12-13.3, 2026-12-13.3-parquet | storytold/photocraft's text: 12,094 pull requests, 11,549 issues, 51,354 conversation comments, 28,044 inline review comments and 28,886 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). Earlier versions miss issues and comments past GitHub's paging caps: use this one. `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `vectorcraft-text` | 2026-12-13.3, 2026-12-13.3-parquet | storytold/vectorcraft's text: 8,867 pull requests, 2,905 issues, 25,871 conversation comments, 21,876 inline review comments and 20,286 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). Earlier versions miss issues and comments past GitHub's paging caps: use this one. `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `solidcraft-text` | 2026-12-13.3, 2026-12-13.3-parquet | tangency-labs/solidcraft's text: 15,447 pull requests, 15,528 issues, 77,782 conversation comments, 33,698 inline review comments and 23,417 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). Earlier versions miss issues and comments past GitHub's paging caps: use this one. `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `prefect-text` | 2026-12-13.3, 2026-12-13.3-parquet | PrefectHQ/prefect's text: 16,080 pull requests, 7,392 issues, 42,569 conversation comments, 27,992 inline review comments and 35,899 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). Earlier versions miss issues and comments past GitHub's paging caps: use this one. `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `mlflow-text` | 2026-12-13.3, 2026-12-13.3-parquet | mlflow/mlflow's text: 21,693 pull requests, 6,339 issues, 73,486 conversation comments, 96,029 inline review comments and 101,449 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). Earlier versions miss issues and comments past GitHub's paging caps: use this one. `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `bun-text` | 2026-12-13.3, 2026-12-13.3-parquet | oven-sh/bun's text: 29,490 pull requests, 19,661 issues, 173,348 conversation comments, 257,447 inline review comments and 255,808 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). Earlier versions miss issues and comments past GitHub's paging caps: use this one. `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `vscode-text` | 2026-12-17.4, 2026-12-17.4-parquet | microsoft/vscode's text: 75,357 pull requests, 261,126 issues, 968,965 conversation comments, 95,234 inline review comments and 87,169 reviews (every review of the pull requests created since 2025-12-16, and of a random 5,000 pull requests (seed 20261211)), with titles, descriptions and bodies (GitHub REST API; no rows skipped). Earlier versions miss issues and comments past GitHub's paging caps, and 2026-12-13.3 has the sampled reviews only: use this one. `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `orca-text` | 2026-12-17, 2026-12-17-parquet | stablyai/orca's text: 49,553 pull requests, 21,516 issues, 115,759 conversation comments, 121,168 inline review comments and 105,385 reviews (every review), with titles, descriptions and bodies (GitHub REST API; no rows skipped). `scripts/github-prs/text` | not yet analysed (fp-2bz.12) |
| `pi-lens-text` | 2026-12-19, 2026-12-19-parquet | apmantza/pi-lens's text: 3,500 pull requests, 2,862 issues, 18,715 conversation comments, 6,293 inline review comments and 3,454 reviews (every review), with titles, descriptions and bodies (GitHub REST API). `scripts/github-prs/text` | note 25; fp-2bz.15 |
| `dataset-survey` | 2026-12-06 | Metadata of the candidate trajectory datasets surveyed | choosing datasets |
| `clean-vs-messy` | 2026-12-17 | zguesmi/clean-vs-messy-code-for-ai-agents at a06816e5, Apache-2.0: one Python invoicing app in two sizes, each clean and messy, with tasks, runner and the results of 200 published runs plus a first try of 30 | notes 32, 35 |

footprint's own results, which research notes' numbers come from, are packages too, made the same way:

| Package | Version | What | Used by |
|---|---|---|---|
| `github-outcomes` | 2026-12-19 | Every change on main with code of 11 GitHub projects measured by fp (`PROJECT.jsonl`, `fp calibrate --dump`), joined to its pull request's review outcomes, agent and human apart (`PROJECT.rows.jsonl`), and pooled (`pool.json`, `pool.txt`; `pool-novscode.json` without VS Code): 14,775 changes, 12,141 joined. The first seven projects' dumps predate interface DOF. `scripts/github-prs/outcomes` | note 24; fp-2bz.14, fp-8sv.20 |
| `validation-results` | 2026-12-16 | Walk-forward validation reports (`fp validate --period week`; wicket also by month): wicket, Beads, Filmcraft, Lightcraft and PhotoCraft, as JSON and as printed tables. `scripts/validate` | note 23 |
| `token-study` | 2026-12-06 | 27,588 published agent runs with their token use, turns and outcome (`runs.jsonl`), their 265 tasks (`tasks.jsonl`), the analyses' task lists, and notes on every field (`README.md`); built from `swe-rebench-trajectories` and `mini-swe-agent-verified`. `scripts/token-study` | `fp mine tokens`; notes 08, 12, 13, 15, 18, 22, 24 |
| `step-labels` | 2026-12-23 | Labelled steps of 300 SWE-rebench runs (two of its 46 parquet files, 33,436 steps: 1.1% of its runs): `labels.jsonl` (`fp mine steps` role × target × result, plus the LLM's `llm_label` for thoughts and commands no rule knows, deepseek-v4.1-flash, blind to the outcome), `steps.jsonl` (the steps without outcome), `runs.jsonl` (outcomes, kept apart), the 300 hand-labelled steps (`hand.jsonl`, `hand.labels.txt`, `hand.txt`) and `agreement.txt`. The hand set was labelled by a Sonnet agent, not a human, and the rules were tuned on it (their numbers are optimistic; the LLM's are not). `scripts/motifs` | note 29; fp-6v1.9 |

**Adding one.** Download or build it with a script under `scripts/` (so it can be made again),
then store and pin it with `scripts/datasets/pin NAME VERSION --what ... --source ... --used-by
... DIR FILE...`, which packs the files (`zstd -19`, or `fp pack-zst`, a lower level of the same format, when there is no zstd) and writes the manifest, and add a row here.
For a `*-text` package's Parquet version, `scripts/datasets/to-parquet` first. Research notes name
the package and version they read; results kept only in a working directory are not results.
