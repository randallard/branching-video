# ADR-1027: The Python strictness bar is basedpyright strict, ruff and ruff format, with no warnings
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
Python's types are optional, so the checker's mode decides how much rung 2 of the ladder
(ADR-1002) is worth. Tested on 2026-12-16 against a probe file and research-kit's 2,900 lines:

- **basedpyright `strict`** reports unannotated functions and parameters (`reportMissingParameterType`,
  `reportUnknown*`), a non-exhaustive `match`, and a missing return on some path. It does **not**
  report an explicit `Any`, and it doesn't report a `# type: ignore` that suppresses nothing.
- **basedpyright `all`** adds `reportAny`, `reportExplicitAny`, `reportUnusedCallResult` and more.
  On research-kit it gives 120 errors, mostly `Any` from parsed JSON plus unused-result noise.
- **ty 1.4.0** (Astral, stable since 2026-12-01) passed research-kit clean, but even with every rule
  set to error it didn't flag the unannotated function. It has no equivalent of strict's
  missing-annotation and unknown-type reports.
- **basedpyright** is pyright's checker distributed as a wheel with its Node runtime inside, so
  `uv.lock` pins it. The plain `pyright` package fetches an npm package on first run, outside the
  lock.

## Decision
- **Types:** basedpyright, `typeCheckingMode = "strict"`, plus `reportUnnecessaryTypeIgnoreComment =
  "error"` and `enableTypeIgnoreComments = false`. That last one means a suppression has to name its
  rule (`# pyright: ignore[reportX]`), the way TypeScript lint bans a bare `@ts-ignore`.
- **Lint:** ruff, selecting at least `E F W I B UP SIM RUF S PT`. `S101` (assert) is allowed in
  tests only.
- **Format:** `ruff format --check`.
- All three block CI, and a warning counts as a failure. Relaxing any of it takes a project ADR.
- **Not ty yet.** It becomes the checker, by a new ADR, when it can report unannotated definitions
  and unknown types as strict does, and its minor releases have stopped carrying breaking changes
  (1.3.0 and 1.4.0 both did). The stance review checks both.

## Alternatives considered
- **mypy `--strict`.** Rejected: slower, and its conformance results trail both pyright and ty.
- **`all` as the baseline.** Rejected on the measured cost. It's offered as an extra instead (ADR-1028).

## Consequences
- An `Any` passes the baseline silently. Projects that want it caught choose the extra.
- basedpyright minor bumps can add errors. Renovate's PR shows them, because CI must pass to merge.
