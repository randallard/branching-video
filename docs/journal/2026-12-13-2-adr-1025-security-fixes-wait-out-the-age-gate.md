# 2026-12-13 (2): ADR-1025, a security fix waits out the age gate unless exposed and urgent

From the template, commit `05a4178` (GitHub), the same day it landed. Ryan made it the top
priority on 2026-12-13, ahead of the dev steps. The plan was recorded first (#92).

## What came over
- [ADR-1025](../adr/1025-security-fixes-wait-out-the-age-gate-by-default.md), copied as is, plus its
  row in the ADR index.
- `renovate.json`: `vulnerabilityAlerts.minimumReleaseAge: "1 day"`. Renovate's security PRs used
  to skip the age gate, and for GitHub Actions nothing else held a young release back.
- `.claude/skills/project-conventions/SKILL.md`: two bullets. Fixing an advisory doesn't mean
  skipping the gate. And `pnpm audit --fix` runs only with `--no-add-release-age-exclusions`.

The template's commit also limits its Kiro agent's tools. branching-video has no `.kiro/`, so that part
doesn't apply. The plan had a comment for `pnpm-workspace.yaml`, but the template put that warning
in the skill instead, so this follows the template.

## Checked
- `pnpm audit` is clean, with no ignores and no `minimumReleaseAgeExclude`. Both age gates are
  1 day. No lockfile change was needed.
- Dependabot vulnerability alerts are on (the API returns 204), so the new `vulnerabilityAlerts`
  block takes effect. ADR-1025's consequences say it does nothing without them.
- `renovate.json` still parses, and docs hygiene is clean.

## Next
Back to the dev steps that were parked for this.
