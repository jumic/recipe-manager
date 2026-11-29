# .github/workflows/dependabot-auto-merge.yml merges Dependabot pull requests
# with a GitHub App token, so the merge commit triggers the workflows on main
# (merges made with GITHUB_TOKEN don't).
#
# Runs triggered by Dependabot see only Dependabot secrets, so the App's client
# ID is one too, although it isn't secret. The App's private key is set by hand
# (`gh secret set --app dependabot AUTOMERGE_APP_PRIVATE_KEY`) and never enters
# Terraform state (ADR-0005).
resource "github_dependabot_secret" "automerge_app_client_id" {
  repository  = github_repository.this.name
  secret_name = "AUTOMERGE_APP_CLIENT_ID"
  value       = var.automerge_app_client_id
}
