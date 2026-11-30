---
name: vrigstad-focus
description: A short brief on what to work on next, for whoever runs it, across their GitHub PRs, reviews and issues in this repo, their Claude sessions and local worktrees, ending in one recommendation. Runs only when typed as /vrigstad-focus. Read-only.
disable-model-invocation: true
---

# Vrigstad focus

Opt-in: `disable-model-invocation` keeps Claude from starting this by itself; it runs only when someone types `/vrigstad-focus`. Read-only: it changes nothing, merges nothing, comments nothing. "Me" below is the person running it (`gh api user -q .login`).

Repo: `OliverRomhagen/vrigstad-joyride`. Gather everything first (run the independent calls in parallel), then rank.

## 1. Gather

- **My open PRs:** `gh pr list --repo OliverRomhagen/vrigstad-joyride --author @me --json number,title,url,isDraft,reviewDecision,mergeable,statusCheckRollup,baseRefName,headRefName,labels,updatedAt`
- **Unresolved review threads on them:** one `gh api graphql` query over those PR numbers for `reviewThreads(first:50){nodes{isResolved comments(first:1){nodes{author{login} body}}}}`. Count the unresolved ones per PR, and say in a line what the oldest asks.
- **PRs waiting on my review:** `gh pr list --repo OliverRomhagen/vrigstad-joyride --search "review-requested:@me" --json number,title,url,author,updatedAt`
- **Everyone else's open PRs** (to spot stacks and approved PRs nobody merged): `gh pr list --repo OliverRomhagen/vrigstad-joyride --search "-author:@me" --limit 50 --json number,title,url,author,isDraft,reviewDecision,baseRefName,headRefName,updatedAt`. A PR whose base isn't `main` is in a stack; group them.
- **Issues:** open `prio:high` ones (`gh issue list --repo OliverRomhagen/vrigstad-joyride --label prio:high --limit 100 --json number,title,url,assignees,labels,blockedBy,closedByPullRequestsReferences,updatedAt`), and any assigned to me (`--assignee @me`, same fields). An issue has a PR already when `closedByPullRequestsReferences` lists an open one, or an open PR's description says `Part of #n`; it is blocked when it has `status:blocked` or `blockedBy.totalCount > 0`.
- **Claude sessions:** `claude agents --json --cwd <repo root>`: each session's `name`, `status` and `state`. Report only one that is waiting on me (not `busy`/`working`), by its name.
- **Local work not pushed:** `git worktree list`, and for each worktree's branch the commits ahead of its upstream (or of `origin/main` when it has none).
- **A message inbox, if you have one** (such as a Plannotator Inbox tool): questions still waiting on me, and finished work handed over that I haven't answered. Skip this when there is none.

## 2. Rank

Put each item in the first bucket that fits:

1. **Others wait on me.** A review requested from me; a question waiting on me; a PR of mine approved and green that only needs merging; a session waiting for input. Oldest first.
2. **My work in flight is stuck.** Red CI (a cancelled smoke run after a stack push is usually a duplicate, not a failure: check before calling it red), a merge conflict, unresolved review threads, a stack that needs `gh stack sync` after a lower PR merged.
3. **Finish before starting.** My drafts and nearly done PRs, and unpushed local work, by the priority of the issue they close. An approved PR at the bottom of a stack comes first: merging it moves the ones above.
4. **Start next.** `prio:high` issues with no PR, not blocked, and unassigned or mine. Recommend starting one only when I have three or fewer PRs open; otherwise say so ("16 PRs open: finish first").

Leave out what needs nothing from me now (a PR waiting on someone else's review, a session doing fine).

## 3. Report

- **First line:** the one thing to do now, and why it comes first.
- Then at most 8 lines, by bucket, one item each: what it is and the action. Link every PR and issue with its title beside its number, and say in the same sentence what it is about in the game or the workflow.
- One closing line counting what was left out ("plus 12 PRs waiting on others, 2 sessions running fine").

No headings or tables unless asked. Act on nothing; offer the first action in one line at most.
