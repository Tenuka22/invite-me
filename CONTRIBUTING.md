# Contributing to invite-me

Thanks for wanting to help. This guide covers how to set up, what to change, and how
to get a pull request merged.

## Ways to help

- **Report a bug** with the bug report form. Include the steps, what you expected, and what happened.
- **Suggest a feature** with the feature request form. Explain the job you are trying to do.
- **Improve the docs.** Typos, unclear steps and missing setup notes are all welcome.
- **Review pull requests.** Test a change on your own device and say what you saw.
- **Add a design.** See [docs/presets.md](docs/presets.md).
- **Fix an accessibility problem.** Keyboard, screen reader, contrast and touch target issues are high priority.

For security issues, do not open a public issue. See [SECURITY.md](SECURITY.md).

## Set up

Follow [docs/getting-started.md](docs/getting-started.md). You need Bun (the repo pins
`bun@1.4.4`) and a Cloudflare account for `bun run dev`. If you only work on the
web app's UI, `bun run dev:web` is enough once `apps/web/.env` points at a running API.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/). The history uses these types:

- `feat`: a new user-visible feature
- `fix`: a bug fix
- `docs`: documentation only
- `refactor`, `test`, `chore`: no behaviour change

Add a scope when it helps. The history uses `web`, `ui` and `guest`:

```
feat(web): add Sanni Tiles preset
fix(guest): keep RSVP buttons reachable on short screens
docs: rewrite getting started
```

Write the subject in the imperative mood, lower case, without a full stop.

Sign off your commits with `git commit -s`. This adds a `Signed-off-by` line, which
certifies that you wrote the change or have the right to submit it (the
[Developer Certificate of Origin](https://developercertificate.org/)). It is recommended,
not required.

## Design rules

The visual system is described in [DESIGN.md](DESIGN.md) and [docs/design-system/](docs/design-system/).
These rules apply to every change in `apps/web` and `packages/ui`:

- **Tokens only.** Colours, radii, shadows and type sizes come from `packages/ui/src/styles/globals.css`. Do not hard-code values in components.
- **No new colours.** If a role is missing, add it to the tokens with a reason, not inline.
- **Components from the library.** Import primitives from `@invite-me/ui/components` (for example `@invite-me/ui/components/button`). Do not add a second button, dialog or menu.
- **Touch targets.** At least 44 by 44 px on mobile and tablet. See [docs/design-system/accessibility.md](docs/design-system/accessibility.md).
- **Text sizes on guest cards.** Body text is at least 16 px, secondary text 14 px, and nothing goes below 12 px. The fit logic in `apps/web/src/presets/fit.ts` enforces this on one screen.
- **Sentence case** for UI text. Plain words. No marketing language and no emoji.
- **Check contrast** for new text pairs. The contrast numbers in `docs/design-system/accessibility.md` show the bar.

## Add or change a preset

Designs live in `apps/web/src/presets/`. Read [docs/presets.md](docs/presets.md) for the file
layout, the registration points and the fit rules.

## Checks before you open a pull request

Run the checks that cover your change. From the repository root:

```sh
bun run check-types          # TypeScript across the workspace, including a web build
bun test packages apps       # tests
bun x oxlint                 # lint
bun run seo-check            # page titles, share images and security headers
bun x oxfmt --check <files>  # formatting, only for the files you changed
```

Two things to avoid:

- **Do not run `bun run check`** to format. It runs `oxfmt --write` on the whole repo. Many
  files are stored with CRLF line endings, and the formatter rewrites about 170 of them.
  Format only your own files, and check the diff before committing.
- **Do not commit `.env` files or secrets.** `apps/server/.env` and `apps/web/.env` are ignored by git. Keep it that way.

Line endings: the repo uses CRLF on Windows checkouts (`core.autocrlf=true`). Keep the
line endings of any file you edit.

## Pull requests

1. Fork the repository and create a branch from `master`.
2. Make a focused change. One topic per pull request.
3. Run the checks above.
4. Open a pull request with the template filled in. Say what changed, why, how you tested it, and attach screenshots for visual changes.
5. Respond to review. A maintainer merges once the checks pass and the change is approved.

GitHub enforces this on `master`: a pull request needs a passing `check` job, one approval and every review
comment resolved, and it is squashed into one commit. Maintainers can push directly for a release, but nobody
can force-push or delete `master`.

Merges to `master` deploy to production through CI, so a merge is a release. See
[docs/deployment.md](docs/deployment.md).

## Licence of contributions

invite-me is licensed under AGPL-3.0-or-later (see [LICENSE](LICENSE)). By submitting a
contribution, you agree that it is licensed under the same terms (inbound = outbound).
You keep your copyright; you grant the project the right to distribute your change under AGPL-3.0-or-later.

## Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).
