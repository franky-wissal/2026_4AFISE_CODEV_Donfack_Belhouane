<#
.SYNOPSIS
  repo-sync - compare the local checkout with its upstream and fast-forward it
  when, and only when, doing so is safe.

.DESCRIPTION
  Safe by design: this script never merges divergent history, never rebases,
  never stashes, never forces and never resets.

  It:
    1. fetches (read-only)
    2. reads branch / upstream / ahead / behind / dirty state
    3. fast-forwards with --ff-only only when the worktree is clean and the
       branch is strictly behind its upstream
    4. reports everything else as a warning and changes nothing

.PARAMETER Path
  Any directory inside the repository. Default: current directory.

.PARAMETER Apply
  Allow the clean fast-forward. Without it, the script only reports.

.PARAMETER Json
  Emit a single machine-readable JSON object instead of the text summary.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .assistant/skills/repo-sync/scripts/sync.ps1

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File .assistant/skills/repo-sync/scripts/sync.ps1 -Apply
#>

[CmdletBinding()]
param(
  [string]$Path = ".",
  [switch]$Apply,
  [switch]$Json
)

$ErrorActionPreference = 'Continue'
$env:GIT_TERMINAL_PROMPT = '0'
$env:GCM_INTERACTIVE = 'never'
$env:GIT_HTTP_LOW_SPEED_LIMIT = '1000'
$env:GIT_HTTP_LOW_SPEED_TIME = '20'

# Git output must never be piped straight into another cmdlet: PowerShell stops
# the native process at the first object and leaves $LASTEXITCODE = -1.
# This helper captures the exit code before anything touches the output.
function Invoke-Git {
  param([string[]]$Arguments)
  $raw = & git -C $script:RepoRoot @Arguments 2>&1
  $code = $LASTEXITCODE
  $lines = New-Object System.Collections.Generic.List[string]
  foreach ($item in $raw) { [void]$lines.Add([string]$item) }
  [pscustomobject]@{
    Exit  = $code
    Lines = $lines
    Text  = ($lines -join "`n")
    First = if ($lines.Count -gt 0) { $lines[0].Trim() } else { '' }
  }
}

function Out-Result {
  param(
    [string]$Status,
    [string]$Repo,
    [string]$Branch,
    [string]$Upstream,
    [int]$Ahead = 0,
    [int]$Behind = 0,
    [int]$Dirty = 0,
    [int]$Untracked = 0,
    [string]$Action,
    [string]$Detail,
    [string]$Head
  )

  if ($Json) {
    [pscustomobject]@{
      status    = $Status
      repo      = $Repo
      branch    = $Branch
      upstream  = $Upstream
      ahead     = $Ahead
      behind    = $Behind
      dirty     = $Dirty
      untracked = $Untracked
      head      = $Head
      action    = $Action
      detail    = $Detail
    } | ConvertTo-Json -Compress
    return
  }

  $line = "repo-sync: $Status"
  if ($Branch) {
    $line += " | branch=$Branch"
    if ($Upstream) { $line += " upstream=$Upstream" }
    $line += " ahead=$Ahead behind=$Behind dirty=$Dirty untracked=$Untracked"
  }
  $line += " | $Action"
  Write-Output $line
  if ($Detail) { Write-Output "  $Detail" }
}

# --------------------------------------------------------------------------
# 1. Locate the repository
# --------------------------------------------------------------------------
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
  Out-Result -Status 'error' -Action 'git-missing' -Detail 'git is not on PATH.'
  exit 0
}

$probe = & git -C $Path rev-parse --show-toplevel 2>$null
$probeExit = $LASTEXITCODE
$script:RepoRoot = ''
foreach ($item in $probe) {
  $candidate = ([string]$item).Trim()
  if ($candidate) { $script:RepoRoot = $candidate; break }
}

if ($probeExit -ne 0 -or -not $script:RepoRoot) {
  Out-Result -Status 'error' -Action 'not-a-repo' -Detail "'$Path' is not inside a git work tree."
  exit 0
}
$repo = $script:RepoRoot

# --------------------------------------------------------------------------
# 2. Current branch and upstream
# --------------------------------------------------------------------------
$branchResult = Invoke-Git @('rev-parse', '--abbrev-ref', 'HEAD')
$branch = if ($branchResult.Exit -eq 0) { $branchResult.First } else { '' }

if ($branch -eq 'HEAD' -or -not $branch) {
  Out-Result -Status 'warn' -Repo $repo -Branch $branch -Action 'detached-head' `
    -Detail 'Detached HEAD: check out a branch before pulling anything.'
  exit 0
}

$upstreamResult = Invoke-Git @('rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}')
$upstream = if ($upstreamResult.Exit -eq 0) { $upstreamResult.First } else { '' }

# --------------------------------------------------------------------------
# 3. Fetch (read-only)
# --------------------------------------------------------------------------
$fetch = Invoke-Git @('fetch', '--prune', '--quiet')

if ($fetch.Exit -ne 0) {
  $text = $fetch.Text.ToLowerInvariant()
  $kind = 'fetch-failed'
  if ($text -match 'could not resolve host|unable to access|timed out|network is unreachable|connection refused|failed to connect') {
    $kind = 'offline'
  } elseif ($text -match 'authentication failed|could not read username|terminal prompts disabled|403|401') {
    $kind = 'auth-failed'
  } elseif ($text -match 'access is denied|permission denied|cannot open') {
    $kind = 'windows-blocked'
  }
  $hint = switch ($kind) {
    'offline' { 'No network / DNS. Local state is unchanged.' }
    'auth-failed' { 'Git credentials rejected. Run: git fetch (interactively) to re-authenticate.' }
    'windows-blocked' { 'Windows blocked file access (Controlled Folder Access). Allow the app or work outside Documents.' }
    default { (($fetch.Lines | Select-Object -First 3) -join ' / ') }
  }
  Out-Result -Status 'warn' -Repo $repo -Branch $branch -Upstream $upstream -Action $kind -Detail $hint
  exit 0
}

# --------------------------------------------------------------------------
# 4. Ahead / behind / dirty
# --------------------------------------------------------------------------
$dirty = 0
$statusResult = Invoke-Git @('status', '--porcelain', '--untracked-files=no')
foreach ($entry in $statusResult.Lines) { if ($entry.Trim()) { $dirty++ } }

$untracked = 0
$untrackedResult = Invoke-Git @('ls-files', '--others', '--exclude-standard')
foreach ($entry in $untrackedResult.Lines) { if ($entry.Trim()) { $untracked++ } }

$headResult = Invoke-Git @('rev-parse', '--short', 'HEAD')
$head = if ($headResult.Exit -eq 0) { $headResult.First } else { '' }

if (-not $upstream) {
  Out-Result -Status 'warn' -Repo $repo -Branch $branch -Dirty $dirty -Untracked $untracked -Head $head `
    -Action 'no-upstream' -Detail "No upstream configured. Run: git push -u origin $branch"
  exit 0
}

$ahead = 0
$behind = 0
$countResult = Invoke-Git @('rev-list', '--left-right', '--count', "HEAD...$upstream")
if ($countResult.Exit -eq 0 -and $countResult.First) {
  $parts = ($countResult.First -split '\s+')
  if ($parts.Count -ge 2) {
    $ahead = [int]$parts[0]
    $behind = [int]$parts[1]
  }
}

# --------------------------------------------------------------------------
# 5. Decide - and change nothing unless it is provably safe
# --------------------------------------------------------------------------
if ($behind -eq 0 -and $ahead -eq 0) {
  Out-Result -Status 'ok' -Repo $repo -Branch $branch -Upstream $upstream -Head $head `
    -Dirty $dirty -Untracked $untracked -Action 'up-to-date' -Detail 'Local checkout matches the remote.'
  exit 0
}

if ($behind -eq 0 -and $ahead -gt 0) {
  Out-Result -Status 'ok' -Repo $repo -Branch $branch -Upstream $upstream -Ahead $ahead -Head $head `
    -Dirty $dirty -Untracked $untracked -Action 'ahead-only' `
    -Detail "$ahead unpushed commit(s). Push with: git push"
  exit 0
}

if ($ahead -gt 0) {
  Out-Result -Status 'warn' -Repo $repo -Branch $branch -Upstream $upstream -Ahead $ahead -Behind $behind -Head $head `
    -Dirty $dirty -Untracked $untracked -Action 'diverged' `
    -Detail 'Local and remote have both moved. Nothing was changed. Resolve with git pull --rebase (or a merge) after reviewing.'
  exit 0
}

if ($dirty -gt 0) {
  Out-Result -Status 'warn' -Repo $repo -Branch $branch -Upstream $upstream -Behind $behind -Head $head `
    -Dirty $dirty -Untracked $untracked -Action 'behind-dirty' `
    -Detail "$behind commit(s) behind, $dirty modified file(s). Not pulling over uncommitted work. Run: git stash && git pull --ff-only && git stash pop"
  exit 0
}

# Clean worktree, strictly behind: a fast-forward is lossless and cannot conflict.
if (-not $Apply) {
  Out-Result -Status 'warn' -Repo $repo -Branch $branch -Upstream $upstream -Behind $behind -Head $head `
    -Action 'behind-clean' -Detail "$behind commit(s) behind. Re-run with -Apply to fast-forward."
  exit 0
}

$merge = Invoke-Git @('merge', '--ff-only', $upstream)
if ($merge.Exit -ne 0) {
  Out-Result -Status 'warn' -Repo $repo -Branch $branch -Upstream $upstream -Behind $behind -Head $head `
    -Action 'fast-forward-failed' -Detail (($merge.Lines | Select-Object -First 3) -join ' / ')
  exit 0
}

$newHeadResult = Invoke-Git @('rev-parse', '--short', 'HEAD')
$newHead = if ($newHeadResult.Exit -eq 0) { $newHeadResult.First } else { '' }

Out-Result -Status 'ok' -Repo $repo -Branch $branch -Upstream $upstream -Head $newHead `
  -Action 'fast-forwarded' -Detail "Fast-forwarded $behind commit(s): $head -> $newHead"
exit 0
