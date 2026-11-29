# Coding standards

The judgement calls a review checks. Mechanical rules are enforced by CI and need no review: `pnpm format:check`, `pnpm lint`, `pnpm typecheck` and `pnpm lint:workflows` (SHA pins with version comments, checkout credentials, job timeouts, workflow security).

## Domain language

- **Glossary terms everywhere.** Name a domain concept with its term from `GLOSSARY.md` in identifiers, comments, test names, UI text and docs. A term's _Avoid_ list names the words to replace, e.g. UI text that calls a Member's data "your account". A vendor's own names for its things stay: Cognito "user pool", "AWS account".
- **One name per concept** across every file it appears in. When a change names something new (e.g. "test Member"), the workflow, the wizard, the ADRs and the code all use that one name. A new domain concept also goes into `GLOSSARY.md`.

## Decisions

- **ADRs hold.** Code follows the decisions in `docs/adr/`. A change that departs from one amends that ADR, or adds one that supersedes it, in the same pull request.

## Setup wizard

- **Stages only.** In `scripts/setup-wizard.sh`, everything above the `STAGES` marker is the generated wizard library. Changes go below the marker: stages and the helpers they use.
