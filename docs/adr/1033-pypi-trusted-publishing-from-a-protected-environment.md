# ADR-1033: Publishing to PyPI uses trusted publishing from a protected environment, never a token
- Status: Accepted
- Date: 2026-12-16
- Deciders: Ryan

## Context
ADR-1014 covers npm. PyPI's report on the 2026 LiteLLM and telnyx compromises traces them to a
long-lived API token exposed through a compromised CI dependency. Its advice to publishers: trusted
publishing (short-lived OIDC tokens), a GitHub environment that needs a review before it runs, no
`pull_request_target`, inputs passed through environment variables, and actions pinned by SHA.
`pypa/gh-action-pypi-publish` generates PEP 740 attestations by default under trusted publishing.

## Decision
Only for a project that publishes to PyPI:
- **Trusted publishing only.** No PyPI API token exists for the project.
- The publish job runs in a GitHub **environment with a required reviewer**, triggered only by a
  release or a tag push on `main`, never by `pull_request_target`, `issue_comment` or `workflow_run`.
- The build (`uv build`) and the publish are **separate jobs**. Only the publish job gets
  `id-token: write`.
- Attestations stay on (the action's default).

## Consequences
- A release needs a person to approve it in GitHub. That's the point.
