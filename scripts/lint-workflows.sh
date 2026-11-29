#!/usr/bin/env bash
# Lints .github/: the workflows, the composite actions and dependabot.yml. The
# CI job runs it; run it locally with `pnpm lint:workflows` after editing them.
#
# Needs actionlint, zizmor, yq and shellcheck on the PATH (macOS:
# `brew install actionlint zizmor yq shellcheck`); CI installs pinned versions.
set -euo pipefail
cd "$(dirname "$0")/.."

# zizmor checks version comments against their SHA pins (missing or wrong)
# only online, with a GitHub token. CI sets GH_TOKEN; locally, gh's is used.
if [[ -z "${GH_TOKEN:-}" ]]; then
  GH_TOKEN=$(gh auth token 2>/dev/null) || {
    echo "Set GH_TOKEN or sign in with 'gh auth login': zizmor needs it to check version comments." >&2
    exit 1
  }
  export GH_TOKEN
fi

status=0

# Syntax and expressions, and every `run:` script through shellcheck.
actionlint || status=1

# Security audits, configured in .github/zizmor.yml.
zizmor --persona pedantic --config .github/zizmor.yml --no-progress . || status=1

# A job without `timeout-minutes` may run for GitHub's default of six hours.
# Jobs that call a reusable workflow (`uses:`) can't set one.
shopt -s nullglob
workflows=(.github/workflows/*.yml .github/workflows/*.yaml)
untimed=$(yq '.jobs | to_entries | .[]
  | select(.value.uses == null and .value["timeout-minutes"] == null)
  | filename + ": job \"" + .key + "\" has no timeout-minutes"' "${workflows[@]}")
if [[ -n "$untimed" ]]; then
  printf '%s\n' "$untimed" >&2
  status=1
fi

exit "$status"
