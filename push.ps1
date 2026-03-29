#!/usr/bin/env pwsh
<#
.SYNOPSIS
  Automated pre-push audit, commit, and push for Market Monitor.

.DESCRIPTION
  Runs a full pre-push safety checklist, stages all changes, commits with a
  conventional commit message, and pushes to origin. Run from repo root.

.EXAMPLE
  .\push.ps1
  .\push.ps1 -Message "fix(ui): correct sector label alignment"
  .\push.ps1 -DryRun
#>

param(
    [string]$Message = "",
    [switch]$DryRun
)

Set-StrictMode -Version Latest
$ErrorActionPreference = "Stop"

$REPO_ROOT = $PSScriptRoot

# ── Helpers ───────────────────────────────────────────────────────────────────

function Write-Step([string]$text) {
    Write-Host "`n==> $text" -ForegroundColor Cyan
}

function Write-Pass([string]$text) {
    Write-Host "  [PASS] $text" -ForegroundColor Green
}

function Write-Fail([string]$text) {
    Write-Host "  [FAIL] $text" -ForegroundColor Red
}

function Write-Warn([string]$text) {
    Write-Host "  [WARN] $text" -ForegroundColor Yellow
}

# ── Step 1: secret safety ─────────────────────────────────────────────────────

Write-Step "1/6  Secret safety check"

Push-Location $REPO_ROOT

# Check that .env is in .gitignore
$gitignore = Get-Content ".gitignore" -Raw
if ($gitignore -match "(?m)^\.env$") {
    Write-Pass ".env is in .gitignore"
} else {
    Write-Fail ".env is NOT in .gitignore — aborting"
    exit 1
}

# Check for any .env files that would be staged
$envFiles = git ls-files --others --exclude-standard | Where-Object { $_ -match "\.env$" }
if ($envFiles) {
    Write-Fail "Untracked .env file(s) found: $envFiles — aborting"
    exit 1
} else {
    Write-Pass "No .env files would be committed"
}

# Verify .env.example contains only placeholder values (no real keys)
$envExample = Get-Content "backend\.env.example" -Raw -ErrorAction SilentlyContinue
if ($envExample -match "ghp_|github_pat_|sk-|[A-Za-z0-9]{32,}") {
    Write-Warn ".env.example may contain real keys — review before continuing"
    $confirm = Read-Host "  Continue anyway? (y/N)"
    if ($confirm.ToLower() -ne "y") { exit 1 }
} else {
    Write-Pass ".env.example has only placeholder values"
}

# ── Step 2: check for staged/unstaged changes ─────────────────────────────────

Write-Step "2/6  Git status"

$status = git status --porcelain
if (-not $status) {
    Write-Warn "No changes to commit. Nothing to push."
    exit 0
}

$fileCount = ($status | Measure-Object).Count
Write-Pass "$fileCount file(s) changed/untracked"
$status | ForEach-Object { Write-Host "       $_" -ForegroundColor DarkGray }

# ── Step 3: verify remote ─────────────────────────────────────────────────────

Write-Step "3/6  Remote check"
$remote = git remote get-url origin 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Fail "No git remote 'origin' configured. Run: git remote add origin <url>"
    exit 1
}
Write-Pass "origin → $remote"

# ── Step 4: stage all changes ─────────────────────────────────────────────────

Write-Step "4/6  Staging all changes"
if (-not $DryRun) {
    git add .
    Write-Pass "All changes staged"
} else {
    Write-Warn "[dry-run] Would run: git add ."
}

# ── Step 5: build commit message ──────────────────────────────────────────────

Write-Step "5/6  Committing"

if ($Message -eq "") {
    # Auto-generate message from staged diff summary
    $diffStat = git diff --cached --stat
    $addedFiles   = ($status | Where-Object { $_ -match "^\?\?" } | Measure-Object).Count
    $modifiedFiles = ($status | Where-Object { $_ -match "^( M|M )" } | Measure-Object).Count

    # Default conventional commit — edit the body to match your changes
    $Message = "chore(release): automated push

- $addedFiles new file(s), $modifiedFiles modified file(s) staged
- Run: git log --oneline -5 to see full history

Automated via push.ps1"
}

if (-not $DryRun) {
    $tmpFile = [System.IO.Path]::GetTempFileName()
    [System.IO.File]::WriteAllText($tmpFile, $Message, [System.Text.Encoding]::UTF8)
    git commit -F $tmpFile
    Remove-Item $tmpFile -Force
    Write-Pass "Committed"
} else {
    Write-Warn "[dry-run] Commit message would be:"
    Write-Host $Message -ForegroundColor DarkGray
}

# ── Step 6: push ──────────────────────────────────────────────────────────────

Write-Step "6/6  Pushing to origin"

if (-not $DryRun) {
    $branch = git rev-parse --abbrev-ref HEAD
    git push origin $branch
    $hash = git log --oneline -1
    Write-Pass "Pushed:  $hash"
    Write-Host "`n  Remote: $remote" -ForegroundColor DarkGray
    Write-Host "  Branch: $branch`n" -ForegroundColor DarkGray
} else {
    Write-Warn "[dry-run] Would run: git push origin <current-branch>"
}

Pop-Location
Write-Host "Done." -ForegroundColor Green
