#!/usr/bin/env bash
set -euo pipefail
title="Monthly automated site verification failed"
report="Automated verification failed: https://github.com/$GH_REPO/actions/runs/$GITHUB_RUN_ID"
if [[ "${1:-}" == "--drill" ]]; then
  title="[DRILL] Monthly site verification notification $GITHUB_RUN_ID"
  report="One-time notification exercise, not a production incident. https://github.com/$GH_REPO/actions/runs/$GITHUB_RUN_ID"
fi
number=$(gh issue list --state open --search "$title in:title" --json number,title --jq ".[] | select(.title == \"$title\") | .number" | head -n 1)
if [[ -n "$number" ]]; then
  gh issue comment "$number" --body "$report"
else
  url=$(gh issue create --title "$title" --body "$report")
  number=${url##*/}
fi
gh issue view "$number" --json number,title,state,url
if [[ "${1:-}" == "--drill" ]]; then
  gh issue close "$number" --comment "Drill completed: GitHub issue creation and retrieval verified. No production incident."
  test "$(gh issue view "$number" --json state --jq .state)" = CLOSED
fi
