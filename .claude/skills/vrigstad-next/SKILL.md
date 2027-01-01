---
name: vrigstad-next
description: A short brief on what to work on next, for whoever runs it, across their GitHub PRs, reviews and issues in this repo, their Claude sessions and local worktrees, ending in one recommendation, or in saying that nothing needs them. Runs only when typed as /vrigstad-next. Read-only.
disable-model-invocation: true
---

# Vrigstad next

Opt-in: `disable-model-invocation` keeps Claude from starting this by itself; it runs only when someone types `/vrigstad-next`. Read-only: it changes nothing on GitHub, merges nothing, comments nothing, and only names the commands that would fix what it finds (`git fetch` is the one local write, to the remote-tracking branches). "Me" below is the person running it (`gh api user -q .login`).

Repo: `OliverRomhagen/vrigstad-joyride`. Gather everything first (run the independent calls in parallel), then rank.

## 1. Gather

- **My open PRs**, cut down to one line each with CI as a single state (the raw check list is about 5 KB per PR):

  ```sh
  gh pr list --repo OliverRomhagen/vrigstad-joyride --author @me --limit 100 --json number,title,url,isDraft,reviewDecision,mergeable,reviewRequests,latestReviews,author,statusCheckRollup,baseRefName,updatedAt -q '.[] | {number, title, url, isDraft, reviewDecision, mergeable, base: .baseRefName, updatedAt, reviewers: (.reviewRequests | length), reviewed: ([.author.login as $me | .latestReviews[] | .author.login | select(. != $me and . != "github-actions" and (endswith("[bot]") | not))] | length), ci: ([.statusCheckRollup[] | (.conclusion // .state // "") | ascii_upcase] as $s | if ($s | length) == 0 then "none" elif any($s[]; . == "FAILURE" or . == "ERROR" or . == "TIMED_OUT" or . == "STARTUP_FAILURE" or . == "ACTION_REQUIRED") then "fail" elif any($s[]; . == "CANCELLED") then "cancelled" elif any($s[]; . == "" or . == "PENDING" or . == "EXPECTED") then "pending" else "pass" end)}'
  ```

  `reviewers` counts only pending requests: GitHub drops a reviewer from `reviewRequests` once they submit a review, so `reviewed` counts the people who did (the automated review, posted as `github-actions`, and other bots left out). A PR has a reviewer when either is above 0, unless its reviews are only comments (bucket 2).
  A check still running has an empty conclusion, so it counts as pending. `none` means no check has started yet (a PR pushed seconds ago): not green.
  `statusCheckRollup` lists every run of a check, so a check fixed by a retitle or a re-run still reads as `fail` here: before calling a PR red, look up the newest run of each failing check's name (`gh pr view <n> --json statusCheckRollup`, by `completedAt`). Matrix jobs that never expanded, such as `Smoke tests (Playwright) shard ${{ matrix.shard }}/3`, are stale too.
- **Review threads and issue priority on them:** one `gh api graphql` query with an aliased `pullRequest(number: n)` per PR above, each asking for `closingIssuesReferences(first:5){nodes{number labels(first:10){nodes{name}}}}` and `reviewThreads(first:50){nodes{isResolved first: comments(first:1){nodes{author{login} body}} last: comments(last:1){nodes{author{login}}}}}`.
  - A PR's priority is the highest `prio:` label among the issues it closes. One that closes none (a `Part of #n` PR, a chore) ranks after those that have one.
  - An unresolved thread waits on me when its last comment isn't mine. When I replied last, it waits on the reviewer: leave it out. Count the threads that wait on me per PR, and say in a line what the oldest asks.
- **PRs waiting on my review:** `gh pr list --repo OliverRomhagen/vrigstad-joyride --search "review-requested:@me" --json number,title,url,author,updatedAt`
- **Everyone else's open PRs** (to spot stacks and approved PRs nobody merged): `gh pr list --repo OliverRomhagen/vrigstad-joyride --search "-author:@me" --limit 100 --json number,title,url,author,isDraft,reviewDecision,baseRefName,headRefName,updatedAt`. A PR whose base isn't `main` is in a stack; group them.
- **Stacks that need a sync:** run `scripts/stale-stacks.sh` (beside this file). It lists every open PR that still holds the commits of a PR since squash-merged into `main`, which is what a stack looks like after a lower PR merged and before `gh stack sync`. Checking the base alone misses these: when the lower PR's branch is deleted, GitHub moves the PR above onto `main`, with the old commits still in it.
- **Issues:** open `prio:high` ones (`gh issue list --repo OliverRomhagen/vrigstad-joyride --label prio:high --limit 100 --json number,title,url,assignees,labels,blockedBy,closedByPullRequestsReferences,updatedAt`), and any assigned to me (`--assignee @me`, same fields). An issue has a PR already when `closedByPullRequestsReferences` lists an open one, or an open PR's description says `Part of #n`; it is blocked when it has `status:blocked` or a `blockedBy` node whose `state` is `OPEN` (the count includes blockers already closed). `blockedBy` is an object, `{nodes, totalCount}`, not a list: read `.blockedBy.nodes[]`, since `.blockedBy[]` gives the list and the count, and reading `.state` from them fails in jq. An older `gh` doesn't know the field at all (2.88.0 stops with `Unknown JSON field: "blockedBy"` before jq runs; 2.105.0 has it): there, read the blockers through GraphQL instead, `gh api graphql -f query='{repository(owner:"OliverRomhagen",name:"vrigstad-joyride"){issues(first:100,states:OPEN,labels:["prio:high"]){nodes{number blockedBy(first:20){nodes{number state}}}}}}'`.
- **Claude sessions:** `claude agents --json --cwd <repo root>`: each session's `name`, `status` and `state`. Report only one that is waiting on me (not `busy`/`working`), by its name. The session running this skill is busy, so it drops out by itself.
- **Local work not pushed:** `git worktree list`, and for each worktree's branch the commits ahead of its upstream (or of `origin/main` when it has none). A branch with no upstream counts as pushed when a remote branch holds it (`git branch -r --contains <branch>` lists one): its commits are on GitHub already.
- **A message inbox, if you have one** (such as a Plannotator Inbox tool): questions still waiting on me, and finished work handed over that I haven't answered. Skip this when there is none.

## 2. Rank

Put each item in the first bucket that fits:

1. **Others wait on me.** A review requested from me; a question waiting on me; a PR of mine approved and green that only needs merging; a session waiting for input. Oldest first.
2. **My work in flight is stuck.** CI `fail` (tell a cancelled smoke shard by how long it ran, not by the message, which is the same for both: one stopped early while a newer run on the PR passed is a duplicate a push cancelled, so leave it out; one that ran its full `timeout-minutes` with no newer run hit the limit, a real red: say so, as the suite needs more shards or faster tests, not a re-run), a merge conflict, review threads that wait on me, a PR out of draft, not approved, with no review requested or submitted (`reviewers` and `reviewed` both 0; the action: request one), or one whose reviewer submitted a review I have since addressed (the action: re-request them), a PR whose reviews are only comments (`reviewers` 0, `reviewed` above 0, `reviewDecision` `REVIEW_REQUIRED`, no thread waiting on me; a comment review drops the reviewer's request, so nobody is left to approve it; the action: re-request whoever commented, whom GitHub dropped, or, when they only ever comment or can't approve, such as an agent account that posts its verdict as a comment, request a collaborator with write access who can, so the brief doesn't send me round to the same commenter again), a PR `scripts/stale-stacks.sh` named (the action: `gh stack sync` from that stack's checkout, or the merge-based steps in AGENTS.md when the stack is kept that way).
3. **Finish before starting.** My drafts, PRs with work left for me, and unpushed local work, by priority (above), then oldest first. An approved PR at the bottom of a stack comes first: merging it moves the ones above. Local commits with no PR whose issue is `prio:low` or `status:future` are held back on purpose while PRs pile up: count them in the closing line, don't list them.
4. **Start next.** `prio:high` issues with no PR, not blocked, and unassigned or mine. With more than three PRs of mine open, list one only when buckets 1 to 3 are empty, and say in the same line how many PRs are open.

Each item goes in one bucket only. An approved PR that isn't green is stuck (bucket 2), not waiting to be merged.

Leave out what needs nothing from me now (a PR waiting on someone else's review, a thread waiting on the reviewer, a session doing fine).

Only name what I can do myself. Once a reviewer is requested, the review is theirs to give: never suggest chasing a review or someone else's merge, asking, tagging or nudging reviewers, or which waiting PR is "closest to merging". A PR out of draft that waits on its requested reviewers goes in the closing count, in no bucket. Merging my own approved, green PR is mine to do, and stays in bucket 1.

## 3. Report

- **First line:** the one thing to do now, and why it comes first. When nothing needs me, it says so plainly, and only bucket 4 and the closing line follow.
- Then at most 8 lines, by bucket, one item each: what it is and the action. Link every PR and issue with its title beside its number, and say in the same sentence what it is about in the game or the workflow.
- One closing line counting what was left out ("plus 12 PRs waiting on others, 2 sessions running fine, 3 commits held back").

No headings or tables unless asked. Act on nothing; offer the first action in one line at most.
