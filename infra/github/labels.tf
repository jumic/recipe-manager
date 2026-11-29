locals {
  # Triage labels as in docs/agents/triage-labels.md, plus the issue types.
  labels = {
    "needs-triage"    = { color = "fbca04", description = "Maintainer needs to evaluate this issue" }
    "needs-info"      = { color = "d4c5f9", description = "Waiting on reporter for more information" }
    "ready-for-agent" = { color = "0e8a16", description = "Fully specified, ready for an AFK agent" }
    "ready-for-human" = { color = "1d76db", description = "Requires human implementation" }
    "wontfix"         = { color = "ffffff", description = "This will not be worked on" }
    "bug"             = { color = "d73a4a", description = "Something isn't working" }
    "enhancement"     = { color = "a2eeef", description = "New feature or request" }
    "documentation"   = { color = "0075ca", description = "Improvements or additions to documentation" }
  }
}

# Authoritative: labels not listed here are deleted on apply.
resource "github_issue_labels" "this" {
  repository = github_repository.this.name

  dynamic "label" {
    for_each = local.labels
    content {
      name        = label.key
      color       = label.value.color
      description = label.value.description
    }
  }
}
