# 2026-12-04 (1): advisories cleared (cross-spawn, minimatch, glob, tar)

Found from cycle-in, whose C3 PR went red on `ts supply chain` and OSV. Advisories published since
the last green run hit the same dev tooling here, so `main` fails those gates too.

**What `pnpm audit` found:** 1 critical, 21 high and 4 moderate advisories.
- **cross-spawn 7.0.6** (under eslint): Windows batch-file command injection, critical. Fixed in 7.1.0.
- **minimatch 11.0.3** (the `minimatch@10` override): three advisories, fixed in 11.0.8.
- **glob 14.0.3** (the `glob@13` override): one moderate, fixed in 14.0.6.
- **tar 7.5.22**: 20 advisories, symlink escapes and header parsing. They are fixed only on 8.x, the
  last in 8.0.2.

**Fix** (`923253b`, `pnpm-workspace.yaml` overrides): cross-spawn, minimatch and glob stay on their
majors with raised floors. tar becomes the third bounded cross-major exception (`>=8.0.2 <9`), beside
glob and minimatch. Its only consumers are node-gyp and pacote under license-checker. They read the
installed tree and never extract a tarball in our gates, so the jump doesn't reach anything we run,
and the licence allowlist passing on tar 8 confirms it. If a consumer breaks, the fallback is an
ignore in both scanners (ADR-0030), not an unbounded range. Everything resolved within the 1-day age
gate: cross-spawn 7.1.2, minimatch 11.0.9, glob 14.0.7, tar 8.1.1.

**Checked locally:** audit clean, signatures (306 packages), the licence allowlist, lint, casts,
159 unit tests, 77 e2e and docs hygiene. OSV couldn't run here, because docker on tenx needs sudo,
so CI's OSV job is its check. Same fix as cycle-in #54.

## Next
1. Merge this PR.
2. The open items from 2026-11-21 still stand: Renovate's lockfile PR #53; the stray
   `changes-for-playthrough-unverified` branch; user guide and glossary; story C1 (loop one step);
   Ryan's real-YouTube aside check and the five manual checks.
