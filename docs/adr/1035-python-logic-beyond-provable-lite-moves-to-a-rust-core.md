# ADR-1035: Python logic that needs more than provable-lite moves into a Rust core
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
ADR-1015 sends TypeScript logic that needs proofs to a Rust core compiled to WASM. Python has the
same ceiling (ADR-1034). The options for proofs are Nagini (research-grade), writing the core in
Dafny and compiling it to Python (a fourth language and toolchain), or Rust, which the template
already proves with Kani and Verus.

## Decision
When Python-side logic needs a proven guarantee, it moves into a **Rust crate held to the Rust tier**
(`#![forbid(unsafe_code)]`, proptest, Kani). Python calls it in one of two ways, chosen per project:
- **As a separate program:** a Rust CLI speaking JSON on stdin and stdout. No FFI, and nothing unsafe
  anywhere. Preferred when calls are coarse.
- **As an extension module** built with PyO3 and maturin, when per-call overhead matters. The PyO3
  bindings live in their **own crate**, which is shell code, and the core crate never depends on PyO3.

The `new-project` interview asks whether any such logic exists, as it does for TypeScript.

## Consequences
- An extension module brings a native build into a project that otherwise installs wheels only
  (ADR-1031). It's our own code, built in CI, so that doesn't conflict, but the project ADR says so.
