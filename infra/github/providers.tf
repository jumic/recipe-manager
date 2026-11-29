# Authenticates with GITHUB_TOKEN, falling back to the GitHub CLI's
# `gh auth token`; the maintainer's token needs the `repo` scope (ADR-0005).
provider "github" {
  owner = "jumic"
}
