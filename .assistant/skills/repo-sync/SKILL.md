---
name: repo-sync
description: Check whether this checkout is in sync with its GitHub upstream and fast-forward it when it is safe. Use at the start of every session, before starting work, and whenever asked "am I up to date with GitHub?", "pull the latest", or "is my repo behind?".
---

# Repo Sync

Compare the local checkout with its upstream and fast-forward it **only when that
is provably safe**. The script never merges divergent history, never rebases,
never stashes, never resets and never forces.

## Run it

From the repository root:

```powershell
powershell -ExecutionPolicy Bypass -File .assistant/skills/repo-sync/scripts/sync.ps1 -Apply
```

- `-Apply` allows the clean fast-forward. Omit it for a read-only check.
- `-Json` prints one JSON object instead of the text summary.
- `-Path <dir>` targets another checkout of the repository.

Do not hand-write `git fetch` / `git pull` instead of running this script.

## What it does

1. `git fetch --prune` (read-only, never prompts).
2. Reads branch, upstream, `ahead`, `behind`, modified-file count and untracked count.
3. If the worktree is **clean** and the branch is **strictly behind** its upstream,
   it runs `git merge --ff-only <upstream>` (no merge commit, cannot conflict).
4. In every other situation it changes nothing and prints a warning.

## Reading the summary

```
repo-sync: ok | branch=main upstream=origin/main ahead=0 behind=3 dirty=0 untracked=2 | fast-forwarded
  Fast-forwarded 3 commit(s): aaca3a0 -> 7be5f5b
```

| `action` | Meaning | What to do |
|---|---|---|
| `up-to-date` | Local matches the remote | Nothing |
| `fast-forwarded` | Clean pull applied | Nothing |
| `behind-clean` | Behind, but `-Apply` was not passed | Re-run with `-Apply` |
| `ahead-only` | Only local commits | `git push` when ready |
| `behind-dirty` | Behind, but files are modified | `git stash && git pull --ff-only && git stash pop` (or commit first) |
| `diverged` | Both sides moved | Review, then `git pull --rebase` or merge — **ask the user first** |
| `no-upstream` | Branch has no tracking branch | `git push -u origin <branch>` |
| `detached-head` | Not on a branch | `git switch <branch>` |
| `offline` / `auth-failed` / `windows-blocked` | The fetch itself failed | Report it; do not retry blindly |

## Rules

- Never resolve a `diverged` state on your own: report it and ask.
- Never discard, stash or reset uncommitted work to force a pull.
- Never force-push or rewrite a branch to "fix" a sync problem.
- If `windows-blocked` is reported, Windows security (Controlled Folder Access)
  is refusing writes in that folder — tell the user instead of retrying.
- A `warn` status is not an error: keep working, but mention it in one sentence.
