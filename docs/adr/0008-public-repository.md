# The repository is public

The app is private (only household Members can sign in), but its source repository is public. On a personal GitHub account, branch protection, rulesets and auto-merge for private repositories require GitHub Pro; the code contains no secrets and no recipe data, and public repositories also get unlimited Actions minutes, secret scanning and CodeQL for free.

## Consequences

- AWS account IDs, role ARNs and alarm e-mail stay out of committed files (gitignored `terraform.tfvars`, GitHub Environment variables).
- Import test fixtures are hand-written; real recipe pages are fetched only at eval time and cached outside git, because their text is copyrighted.
- Workflows from fork PRs need approval; prod deploys need the maintainer's approval anyway.
