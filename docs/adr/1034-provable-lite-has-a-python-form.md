# ADR-1034: provable-lite has a Python form, and symbolic search strengthens rung 3 without reaching rung 4
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
ADR-1002's ladder names tools for Rust and TypeScript only. For Python, the rungs have to be mapped
honestly. Current tooling, read 2026-12-16:

- **Hypothesis** is the property-testing standard. Under `CI=true` it loads a built-in `ci` profile
  (`derandomize=True`, no example database, no deadline), so runs on CI are reproducible without config.
- **CrossHair** (0.0.11x) searches for counterexamples symbolically with Z3, also as a Hypothesis
  backend. Its own docs: no counterexample "does not guarantee that the property holds". It searches
  well and proves nothing.
- **Nagini** (ETH Zürich, on Viper) does prove properties of a typed subset of Python, but it needs
  Java, supports 3.12 to 3.14, and had 6 commits in the last three months, with no production users
  anyone could find.
- **HypoFuzz**, now part of Hypothesis, runs the same tests coverage-guided for hours. It suits a
  scheduled job, not every push.

## Decision
A Python project's ceiling is **provable-lite**, mapped as:
- **Rung 1, memory safety:** the CPython runtime. The core is pure Python: no `ctypes`, `cffi` or C
  extension of our own.
- **Rung 2, illegal states unrepresentable:** strict types (ADR-1027), frozen dataclasses, `Enum` and
  `Literal`, and `match` checked exhaustive (`assert_never` in the default arm).
- **Rung 3, properties across generated inputs:** Hypothesis on the pure core, asserting real
  invariants.
- **Rung 4, not claimed.** No Python verifier is fit for this standard today.

CrossHair, as a Hypothesis backend or `crosshair check` on contracts, is **allowed as a stronger
search inside rung 3**, never written down as rung 4. HypoFuzz is allowed as a scheduled job and never gates.

## Consequences
- Python and TypeScript share a tier, and a review grades both the same way.
- **Promotion condition:** if Nagini, or a successor, gets a maintained release on the current Python
  line and a CI-friendly runner, a stance review considers a rung-4 path for Python.
