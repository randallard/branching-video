# ADR-1036: No behaviour-analysing dependency scanner yet; revisit when a compromise reaches a version range in use
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
The template's dependency checks are layered:

- **Before anything installs:** new releases wait one day (pnpm `minimumReleaseAge`, Cargo
  `global-min-publish-age`, uv `exclude-newer`; ADR-1007, ADR-1016, ADR-1030). pnpm also fails on
  weaker trust evidence than a package's earlier releases (`trustPolicy: no-downgrade`), refuses
  git and tarball dependencies (`blockExoticSubdeps`), and blocks unreviewed build scripts. Python
  installs wheels only (ADR-1031).
- **After:** two advisory scanners per language (`pnpm audit` and OSV; pip-audit and OSV; cargo-deny's
  RustSec check), and `pnpm audit signatures` verifies every npm package's registry signature.

All of these catch an attack only once it's reported, or once it shows a sign the settings look for. A
behaviour-analysing tool (Socket.dev or similar) reads what each new version *does* on publication
day: new install scripts, network calls, obfuscated code, maintainer changes. It is the one thing that
could flag an attack nobody has reported yet. It is also a third-party app with read access to the
repository, which is supply-chain surface of its own.

A downstream project deferred it in July 2026 and kept it deferred at stance reviews on 2026-10-31 and
2026-12-16. Over 2026, npm's compromises (Axios in March, live 2–3 hours; ChainDrop in August; the
November campaigns) were mostly pulled within hours. ChainDrop compromised keyv, which was in that
project's tree, but in a major version (6.0.0) the project didn't use (5.6.0).

## Decision
Projects don't wire in a behaviour-analysing scanner. The layered checks above are the posture.

**Revisit** (in a stance review, by a new ADR) when a compromise reaches a version range a project
actually uses, whether or not the checks stopped it. A compromised package elsewhere in the tree, in a
range the project doesn't resolve, doesn't count.

## Consequences
- No third-party app reads project repositories, and Renovate's PRs carry no scanner comments.
- An attack that stays unreported past the one-day wait, keeps normal-looking provenance and needs no
  build script would reach a project. That window is accepted, and narrow.
- Each stance review's advisory check asks the trigger's question: did a compromise reach a version
  range in use?
- A project that wants a scanner anyway can add one by its own ADR; this sets the default.

## Alternatives considered
- **Install Socket's GitHub app on every project.** Rejected for now: it adds a third party with read
  access everywhere, for a window the existing checks mostly close.
- **Leave it as a gap noted in each project's PROGRESS.** Rejected: it has been weighed twice, with
  reasons, so it is a decision, and a template decision saves each new project rediscovering it.
