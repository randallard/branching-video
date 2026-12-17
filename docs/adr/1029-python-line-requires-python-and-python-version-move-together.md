# ADR-1029: CI, `.python-version` and the `requires-python` floor share the newest stable Python line
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
ADR-1022 put Node's CI version, `engines` floor and `@types/node` on one line, because a floor CI
never runs is a floor nobody tests. Python has no LTS: each minor gets two years of bugfixes, then
security fixes to five years (PEP 790 for 3.15). 3.15.0 shipped 2026-10-09 and 3.15.1, a security
release, on 2026-10-21. ruff and basedpyright both infer the target version from the project when
it isn't set, so the line can live in two places instead of four.

## Decision
- **`.python-version`** holds the minor (`3.15`). uv installs it locally and in CI, so they match.
- **`requires-python`** is `>=` that same minor.
- ruff's `target-version` and basedpyright's `pythonVersion` stay **unset**, so they follow the two above.
- **Which line:** the newest stable minor, once its `.1` release is out and the lockfile resolves
  on it with wheels only (ADR-1031). Today that's **3.15**. Both places move together, by hand, and
  Renovate is told not to move either (ADR-1021).

## Consequences
- A dependency without wheels for the new line holds the move back. That's recorded in a project ADR
  naming the package, not worked around with a source build.
- Projects already on an older line (research-kit is on 3.13) are behind until they adopt this.
