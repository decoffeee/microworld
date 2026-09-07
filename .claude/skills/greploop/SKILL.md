---
name: greploop
description: >
  Iteratively improves a GitHub PR until Greptile gives it a 5/5 confidence score with
  zero unresolved comments: trigger review, fix actionable comments, push, re-trigger,
  repeat (max 5 rounds). Use only when Greptile is installed on the repo and the user
  asks for it or /pre-pr invokes it.
license: MIT
compatibility: Requires git and an authenticated gh CLI, and Greptile installed on the repo.
metadata:
  author: greptileai
  version: "1.3-github-only"
allowed-tools: Bash(gh:*) Bash(git:*)
---

# Greploop (GitHub)

## Inputs

- **PR number** (optional). Otherwise detect the PR for the current branch:

```bash
gh pr view --json number,headRefName -q '{number: .number, branch: .headRefName}'
```

Switch to the PR branch if not already on it.

## Loop — max 5 iterations

### A. Trigger a review

Push pending changes, wait ~5s, then only if Greptile is not already running:

```bash
STATE=$(gh pr checks <PR> --json name,state | jq -r '.[] | select(.name | test("greptile"; "i")) | .state')
[ "$STATE" != "PENDING" ] && [ "$STATE" != "IN_PROGRESS" ] && gh pr comment <PR> --body "@greptile review"
```

Poll the check run on the head SHA until `status == completed`:

```bash
HEAD_SHA=$(gh pr view <PR> --json headRefOid -q .headRefOid)
gh api "repos/{owner}/{repo}/commits/$HEAD_SHA/check-runs" --jq '.check_runs[] | select(.name | test("greptile"; "i")) | {status, conclusion}'
```

### B. Fetch the result

Check all three sources and use the **most recently updated**:

1. PR body — `gh pr view <PR> --json body -q .body`
2. Issue comments — `gh api --paginate "repos/{owner}/{repo}/issues/<PR>/comments?per_page=100"`
   (Greptile edits the same comment each round: read its current body, including the
   "Prompt to fix all with AI" section)
3. Reviews — `gh api repos/{owner}/{repo}/pulls/<PR>/reviews` (author `greptile-apps[bot]`)

Parse the confidence (`N/5`) and fetch unresolved inline comments:

```bash
gh api repos/{owner}/{repo}/pulls/<PR>/comments
```

### C. Exit conditions

Stop when confidence is **5/5 and zero unresolved comments**, or after 5 iterations.

### D. Fix

For each unresolved comment: read the file in context; if actionable, fix it; if
informational or a false positive, note why. Apply the repo rules while fixing — never
introduce an anti-pattern to satisfy a comment.

### E. Resolve threads

```bash
gh api graphql -f query='query($cursor:String){ repository(owner:"OWNER",name:"REPO"){ pullRequest(number:PR){ reviewThreads(first:100,after:$cursor){ pageInfo{hasNextPage endCursor} nodes{ id isResolved comments(first:1){ nodes{ body path author{login} } } } } } } }'
gh api graphql -f query='mutation { t1: resolveReviewThread(input:{threadId:"ID1"}){ thread{ isResolved } } }'
```

### F. Commit and push

Stage **only the files you changed** (explicit paths, never `git add -A`), commit in the
repo format (`[<app-or-package>/<area>] fix: address Greptile review (round N)`), push,
wait ~5s, and return to A.

## Report

```
Greploop complete.
  Iterations:    N
  Confidence:    X/5
  Resolved:      N comments
  Remaining:     N
```

If stopped at the iteration cap, list every remaining comment with `file:line` and the
next step for each.
