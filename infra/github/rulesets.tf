locals {
  # App ID of GitHub Actions, so a required check can't be satisfied by a
  # status from any other integration.
  github_actions_app_id = 15368
}

resource "github_repository_ruleset" "main" {
  name        = "main"
  repository  = github_repository.this.name
  target      = "branch"
  enforcement = "active"

  # No bypass actors: nobody, admins included, pushes to main directly.

  conditions {
    ref_name {
      include = ["~DEFAULT_BRANCH"]
      exclude = []
    }
  }

  rules {
    deletion         = true
    non_fast_forward = true

    pull_request {
      # A single maintainer can't approve their own pull requests.
      required_approving_review_count = 0
      allowed_merge_methods           = ["squash"]
    }

    required_status_checks {
      # Check names are the job names in .github/workflows/ci.yml and pr-title.yml.
      required_check {
        context        = "CI"
        integration_id = local.github_actions_app_id
      }
      required_check {
        context        = "Semantic PR title"
        integration_id = local.github_actions_app_id
      }
    }
  }
}
