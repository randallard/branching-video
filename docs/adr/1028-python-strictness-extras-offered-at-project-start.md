# ADR-1028: Python's strictness extras are offered at every project start
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
ADR-1012 makes the TypeScript extras (an `any` registry, accessibility lint) a deliberate yes-or-no
at project start. Python has the same gap: the strict baseline (ADR-1027) lets an explicit `Any` through,
and a UI built from Python (a static site, for example) can ship inaccessible pages.

## Decision
The `new-project` interview always asks about two extras for a Python project, and records each
answer in a project ADR, yes or no:

- **An `Any` registry:** turn on basedpyright's `reportAny` and `reportExplicitAny` as errors. Every
  remaining `Any` is suppressed with its rule named and a reason inline, and listed in
  `docs/any-registry.md`. Parsed JSON is the usual source: give it a `TypedDict` or a validating
  constructor at the shell's edge instead.
- **Accessibility checks** for anything that renders pages: axe-core against the built output in CI.

## Consequences
- Every Python project has a recorded answer. Existing ones get the question at compliance review.
