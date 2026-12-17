# ADR-1030: uv installs are locked in CI, and new releases wait one day, set explicitly in `pyproject.toml`
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
The other two languages lock installs in CI (ADR-1006, frozen pnpm installs) and gate new versions
for a day at the package manager (ADR-1007, ADR-1016). uv supports both natively: `exclude-newer`
takes a relative duration since 0.9.17, and uv records it in `uv.lock` (`exclude-newer-span =
"P1D"`). uv's `--locked` fails when `uv.lock` doesn't match `pyproject.toml`. `--frozen` skips that
check, and nothing else enforces it. PyPI's incident report on the LiteLLM and telnyx attacks
(2026-04-02) asks consumers for lockfiles with hashes and a cooldown. Malicious versions were live
for about 2.5 and 3.7 hours.

## Decision
- `uv.lock` is committed, and CI runs **`uv sync --locked`**, never `--frozen`.
- `[tool.uv]` sets **`exclude-newer = "1 day"`** explicitly, matching the other languages' one day
  ([ADR-1025](1025-security-fixes-wait-out-the-age-gate-by-default.md) governs going early for a fix:
  `exclude-newer-package = { <name> = false }` for that one package, removed the next day).
- `[tool.uv]` sets **`required-version`** to the floor that reads this lockfile, and CI pins the
  exact uv version in `setup-uv`. A uv **major or minor** bump is a deliberate PR, read for changed
  defaults, like a pnpm major (ADR-1016).

## Alternatives considered
- **Three days**, which cooldowns.dev and PyPI's report show. Rejected for consistency: every
  language here waits one day, and a different gate per language is a rule nobody remembers.
  Revisit all three together if a stance review says one day is too short.

## Consequences
- A fresh release can't be added for a day, even by hand. That's the point.
