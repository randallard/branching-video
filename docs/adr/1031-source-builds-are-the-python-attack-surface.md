# ADR-1031: Source builds are Python's install-script surface, so uv installs wheels only
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
Installing a Python source distribution runs its build backend, which is arbitrary code with the
installer's permissions. That's Python's equivalent of npm install scripts (blocked by default here)
and Rust's `build.rs` (ADR-1008). A wheel installs without running package code. uv's `no-build`
refuses source builds for dependencies. Tested 2026-12-16: `uv sync --locked --no-build` still
installs the project itself (uv's docs: first-party packages "will still be built"). uv has no
per-package allow-list under `no-build`: `no-build-package` only adds packages to the deny side.

## Decision
`[tool.uv]` sets **`no-build = true`**. A dependency that ships only a source distribution is an
exception, recorded in a project ADR that names the package and why there's no wheel. Because uv
can't exempt one package, the ADR turns `no-build` off for the project and adds a CI step that fails
if any package in `uv.lock` other than the named ones has no wheel. Read the package's build script
first, and run its first build in CI or a container, not on a workstation with credentials.

## Consequences
- A pure-Python package with no wheel on PyPI needs an ADR before it can be used. Most packages
  publish wheels, so that should be rare.
- Pairs with the Python line rule (ADR-1029): a missing wheel for a new Python line is a reason to
  wait, not to build.
