# Security policy

## Supported version

Only the latest `master` is supported. It is what runs at [invite-me.tenu22.dev](https://invite-me.tenu22.dev).
If you host your own copy, update to it before you report.

## Reporting a vulnerability

Please report security problems privately. Do not open a public issue or pull request for them.

Use a private [GitHub security advisory](https://github.com/Tenuka22/invite-me/security/advisories/new).
If that is not possible, message [@Tenuka22](https://github.com/Tenuka22) on GitHub and ask for a private channel.

Include:

- the affected part (web app, API route, guest link, print or PDF, auth, infrastructure),
- steps to reproduce, or a proof of concept,
- the impact you expect, and
- whether you have shared the details with anyone else.

Do not test against other people's invitations, guest links or accounts. Use your own
account and your own deployment.

## What to expect

This is a small project with one maintainer. The aim is to acknowledge a report within
a week, to keep you informed while it is fixed, and to credit you in the release notes if
you want credit. Timelines depend on severity and on how much work the fix needs.

## Scope

In scope: the code in this repository and the default deployment described in [docs/deployment.md](docs/deployment.md).

Out of scope: problems in Cloudflare, Google, GitHub or other third-party services themselves,
and issues that need a compromised machine or stolen credentials.

## Secrets

Never put real secrets in an issue, a pull request, a screenshot or a log. The values that matter most:

- `BETTER_AUTH_SECRET` signs sessions.
- `INVITE_LINK_KEY` derives every guest link. If it leaks, anyone who has the key can forge links. Rotating it revokes all links already sent.

If you think a secret has leaked, rotate it first, then report.
