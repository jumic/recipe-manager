locals {
  repository = "recipe-manager"
}

# The repository was created by hand before this configuration existed.
import {
  to = github_repository.this
  id = local.repository
}

resource "github_repository" "this" {
  name        = local.repository
  description = "A private, ad-free home for a household's cooking recipes"

  # Public for free rulesets, auto-merge, secret scanning and CodeQL (ADR-0008).
  visibility = "public"

  has_issues      = true
  has_projects    = true
  has_wiki        = false
  has_discussions = false

  # Squash only, with the (semantic) PR title as the commit title.
  allow_squash_merge          = true
  allow_merge_commit          = false
  allow_rebase_merge          = false
  squash_merge_commit_title   = "PR_TITLE"
  squash_merge_commit_message = "COMMIT_MESSAGES"
  allow_auto_merge            = true
  delete_branch_on_merge      = true

  security_and_analysis {
    secret_scanning {
      status = "enabled"
    }
    secret_scanning_push_protection {
      status = "enabled"
    }
  }

  lifecycle {
    prevent_destroy = true
  }
}

resource "github_repository_vulnerability_alerts" "this" {
  repository = github_repository.this.name
  enabled    = true
}

resource "github_repository_dependabot_security_updates" "this" {
  repository = github_repository.this.name
  enabled    = true

  depends_on = [github_repository_vulnerability_alerts.this]
}

resource "github_actions_repository_permissions" "this" {
  repository      = github_repository.this.name
  enabled         = true
  allowed_actions = "selected"

  allowed_actions_config {
    github_owned_allowed = true
    verified_allowed     = true
    patterns_allowed = [
      "amannn/*",
      "aws-actions/*",
      "pnpm/*",
      # Not in the `actions`/`github` organisations, so not "GitHub-owned";
      # listed explicitly rather than relying on their Marketplace verification.
      "dependabot/fetch-metadata@*",
      "hashicorp/setup-terraform@*",
    ]
  }
}

# The provider has no resource for these two settings, so they are applied
# through the REST API with the gh CLI. They are re-applied whenever the
# desired value below changes; drift made in the UI is not detected.

resource "terraform_data" "codeql_default_setup" {
  triggers_replace = {
    languages = "actions,javascript-typescript"
  }

  provisioner "local-exec" {
    command = <<-EOT
      gh api --method PATCH repos/${github_repository.this.full_name}/code-scanning/default-setup \
        -f state=configured -f query_suite=default \
        -f 'languages[]=actions' -f 'languages[]=javascript-typescript' >/dev/null
    EOT
  }

  # Default setup runs github/codeql-action, so the Actions policy must be in place.
  depends_on = [github_actions_repository_permissions.this]
}

resource "terraform_data" "fork_pr_approval" {
  triggers_replace = {
    approval_policy = "all_external_contributors"
  }

  provisioner "local-exec" {
    command = <<-EOT
      gh api --method PUT repos/${github_repository.this.full_name}/actions/permissions/fork-pr-contributor-approval \
        -f approval_policy=all_external_contributors >/dev/null
    EOT
  }
}
