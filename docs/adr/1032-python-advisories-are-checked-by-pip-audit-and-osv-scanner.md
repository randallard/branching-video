# ADR-1032: Python advisories are checked by pip-audit and OSV-Scanner, and every ignore is written in both
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
TypeScript runs two scanners (`pnpm audit` and OSV-Scanner), and every ignore is written in both,
each naming the other. For Python, tested on 2026-12-16:

- **OSV-Scanner v2.7.1** reads `uv.lock`: research-kit's CI log says "found 25 packages", matching the lock.
- **`uv audit`** exists in uv 0.13.12 but prints "experimental and may change without warning".
- **pip-audit 2.10.1** (PyPA) audits `uv export --format requirements.txt`, with `--disable-pip
  --require-hashes`, without resolving anything again.

pip-audit's default service is PyPI's own vulnerability data, which comes from the PyPA advisory
database, and that database also feeds OSV. So the second scanner adds an independent reader of the
lockfile and a different query path, not a second advisory source. That still catches a parser that
quietly reads less than it should (ADR-1018's failure).

## Decision
- A `python supply chain` CI job runs pip-audit, pinned in the dev dependency group so `uv.lock`
  pins it too, against the hashed export of every dependency group.
- OSV-Scanner's existing job runs whenever `pyproject.toml` exists.
- An ignore goes in **both**: a `--ignore-vuln` line in the pip-audit step and an entry in
  `osv-scanner.toml`, each with the same reason and retirement condition, and each naming the other.

## Consequences
- **Promotion condition:** when `uv audit` leaves preview, a stance review decides whether it
  replaces pip-audit. It reads OSV too, so it wouldn't add a source.
