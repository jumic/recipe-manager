# The GitHub repo is managed by Terraform, applied from a laptop

Repository settings (squash-only merges, branch protection, Dependabot and security updates, labels, GitHub Environments with their AWS role ARNs) are defined with the Terraform GitHub provider in `infra/github`. State lives in an S3 bucket in the **prod** AWS account with native S3 locking. `terraform apply` and drift `plan` are run from the maintainer's laptop; CI only runs `fmt -check` and `validate`.

We avoided a CI-driven apply because it needs a long-lived token with admin rights on the very repo whose workflows could then change it. The state sits in the prod account because no separate tooling account exists and prod is the account with the longest-lived resources.

Secrets are the exception, so they never enter Terraform state:

- the auto-merge GitHub App's private key: the App is created by hand (GitHub offers no API for it) and its key is set with `gh secret set --app dependabot`;
- the smoke-test Member's e-mail and password, set as `dev` Environment secrets by `scripts/setup-wizard.sh members`, which also generates the password.
