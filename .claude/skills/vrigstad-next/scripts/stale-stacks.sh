#!/usr/bin/env bash
# Lists open PRs that still hold the commits of a PR that has since been squash-merged, without the squash: the
# stack above that merge needs `gh stack sync` (or, for a merge-based stack, the merge steps in AGENTS.md).
# A PR that holds both the merged PR's head and its squash commit has already been moved the merge-based way, and is
# left out. Read-only on GitHub; it only fetches, which updates the local remote-tracking branches.
set -euo pipefail

REPO=OliverRomhagen/vrigstad-joyride
RECENT_MERGES=30 # older merges have long been synced, and each one costs a git call per open PR

git fetch -q origin
# gh lists merged PRs by when they were opened, not merged, so a long-lived PR that merged today can be far down:
# fetch plenty and keep the newest by merge date.
merged=$(gh pr list --repo "$REPO" --state merged --limit 200 --json number,headRefOid,mergeCommit,mergedAt \
  -q "sort_by(.mergedAt) | reverse | .[:$RECENT_MERGES][] | \"\(.number) \(.headRefOid) \(.mergeCommit.oid)\"")

gh pr list --repo "$REPO" --limit 100 --json number,headRefOid -q '.[] | "\(.number) \(.headRefOid)"' |
  while read -r pr head; do
    while read -r merged_pr merged_head squash; do
      # A commit missing locally (a fork's branch) makes merge-base fail, which reads as "not held".
      if git merge-base --is-ancestor "$merged_head" "$head" 2>/dev/null &&
        ! git merge-base --is-ancestor "$squash" "$head" 2>/dev/null; then
        echo "#$pr still holds merged #$merged_pr: needs a sync"
      fi
    done <<<"$merged"
  done
