# ADR-1025: A security fix waits out the one-day age gate unless we're exposed and it's urgent
- Status: Accepted
- Date: 2026-12-12
- Deciders: Ryan

## Context
New releases wait one day before we install them ([ADR-1007](1007-one-day-crate-cooldown-via-cargo-min-publish-age.md),
[ADR-1016](1016-pnpm-supply-chain-settings-stay-explicit.md),
[ADR-1021](1021-projects-start-with-a-renovate-config.md)). The template never said what to do when
the new release is the fix for an advisory that has turned CI red. ADR-1007 names a bypass for "an
urgent security release" without saying what counts as urgent or how to check one.

The question came up on 2026-12-12, when minimatch and tar advisories blocked every Renovate PR in
two downstream repos. Two things had been run together:

- **An override chooses a version. It doesn't skip the age gate.** pnpm applies
  `minimumReleaseAge` to what an override resolves to. Those fixes were about two weeks old. One
  repo needed only a lockfile refresh, the other a refresh and one bounded override, and pnpm
  passed over releases that were hours old on the way.
- **Skipping the gate is a separate act**, and it trades one risk for another. Waiting costs at
  most a day of exposure to a known bug. Going early risks installing a hijacked release in the
  hours before anyone notices: the `arrayref` payload in ADR-1007 was live for 86–107 minutes.

What current sources say (checked 2026-12-12):

- CISA's SSVC decides urgency from exploitation, automatability, technical impact and the effect on
  the organisation, not from a severity score. Its lower outcomes are fixed "within standard update
  timelines" (https://www.cisa.gov/ssvc). CISA publishes its values in each CVE record, and lists
  bugs known to be exploited in its KEV catalog.
- pnpm can exempt one exact version from the gate
  (https://pnpm.io/settings/dependency-resolution). `pnpm audit --fix` adds such exemptions by
  itself unless told not to (https://pnpm.io/cli/audit).
- Renovate's security PRs skip its own `minimumReleaseAge` by default
  (https://docs.renovatebot.com/configuration-options/#vulnerabilityalerts). pnpm still refuses a
  young npm package. Nothing does that for a GitHub Action.
- npm provenance links a package to its source and build. It "does not guarantee the package has no
  malicious code" (https://docs.npmjs.com/generating-provenance-statements).

## Decision
**1. If a fixed version is at least a day old, it's a normal fix.** Refresh the lockfile. If a
parent's range won't allow the fixed version, add an override bounded below the next major. Full CI
decides, as for any update. The age gate stays on.

**2. If every fixed version is younger than a day, wait.** The red scan stays red: don't add an
ignore for the wait. Go early only when **both** are true:

- **We're exposed.** The affected code ships, or handles untrusted input or secrets in CI.
- **It's urgent.** The CVE is in CISA's KEV catalog, or CISA's SSVC values for it are
  `Automatable: yes` and `Technical Impact: total`.

**3. Going early, all of these apply:**

- Take the lowest fixed version the advisory names.
- Check its provenance, and read the diff from the version we have for new install scripts, new
  dependencies and code the advisory doesn't explain.
- Exempt that exact version only (`minimumReleaseAgeExclude: ["name@1.2.3"]`), never the package
  name alone, and never by lowering `minimumReleaseAge`. For a crate, set ADR-1007's variable for
  one `cargo update -p <crate> --precise <version>` command. For an action, pin the fixed release's SHA.
- Full CI passes, and a person merges it. It doesn't automerge.
- The PR records the advisory, why we're exposed, why it's urgent and what was checked. The
  exemption's comment names the advisory and the day it comes out.
- Remove the exemption the next day.

**4. The tools don't decide this for us.** `renovate.json` sets
`vulnerabilityAlerts.minimumReleaseAge` to `"1 day"`. `pnpm audit --fix` is run only with
`--no-add-release-age-exclusions`.

The "exposed" and "urgent" cut-offs are ours. SSVC supplies the inputs, not this threshold.

## Alternatives considered
- **Let every security fix skip the gate**, as Renovate and Dependabot do for their own waits. Most
  advisories in these projects are in dev tools and nobody is exploiting them, so it would give up
  the gate often for little.
- **Never skip it.** Simple, but wrong on the day an exploited bug is in code that ships.
- **Decide by CVSS score.** A score doesn't say whether anyone is exploiting the bug or whether we
  run the code. tar's 21 "high" advisories were all in a licence checker.
- **Ignore the advisory until the fix is old enough.** An ignore outlives its reason, and
  `project-conventions` already rules it out.

## Consequences
- `main` can be red for up to a day while a fix ages, and PRs queue behind it. That's intended.
- A fix that needs a new major (tar 7 to 8) gets an override that crosses it, so the job that uses
  the package has to run, not just the scanners.
- **Adopting it:** copy this ADR, the `vulnerabilityAlerts` block and the `project-conventions`
  bullets. Renovate raises security PRs only if the repo has Dependabot alerts turned on; without
  them the block does nothing until they are.
- Promotion condition: revisit if a fix we waited for is exploited during the wait, if pnpm or
  Renovate changes these defaults, or if the gate's length changes.
