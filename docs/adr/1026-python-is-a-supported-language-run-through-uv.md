# ADR-1026: Python is a supported language, always run through uv
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
The template offered Rust and TypeScript only. A downstream research project (research-kit) needed
Python anyway, because its sites are built by a Python tool (Zensical, MkDocs-compatible). It wrote its
own Python rules as project ADRs (one language choice, one rigor tier, one supply-chain posture) and
ran them in CI for a month before this ADR. Python projects built from the template had no shared
bar, so a compliance review could only check each one against itself.

## Decision
Python joins Rust and TypeScript as a template language, held to its own section of
`project-conventions`. **uv is the only tool for it:** one `pyproject.toml`, a committed `uv.lock`,
and `uv run` for every command. No `requirements.txt`, no hand-made virtualenv, no pip in CI.
`ci.yml` detects `pyproject.toml` and runs the Python jobs, which skip themselves without one, like
the other languages.

The language defaults don't change: TypeScript for anything with a UI, Rust for CLIs, daemons and
backends. Python is chosen when its ecosystem is the reason: the build tool, the data or science
libraries, or the people who'll run it already have Python. The `new-project` interview records why.

## Alternatives considered
- **Keep Python out, and let each project write its own rules.** Rejected: it's how research-kit
  started, and it leaves no common standard to review against.
- **pip with `pip-tools` or Poetry.** Rejected: uv gives a hashed lockfile, a native release-age
  gate (ADR-1030), and an installer that won't build source packages unless allowed (ADR-1031), in
  one tool with the Python install included.

## Consequences
- The template's name still says "rust-typescript". Renaming it is a separate decision.
- The Python jobs are dormant in the template repo itself, which has no `pyproject.toml`.
- **Promotion condition:** if a second Python package manager becomes the ecosystem default, or
  uv's licence or governance changes, revisit in a stance review.
