---
name: github-pr-review
description: "Use when preparing code for GitHub — auditing files before a push, generating PR/commit descriptions, checking .gitignore completeness, validating .env.example matches config.py, auditing requirements.txt for unused deps, and reviewing diffs. Triggers: push, PR, pull request, commit, git, release, review, changelog, audit, cleanup, gitignore, requirements, env example."
---

# GitHub PR Review Skill

## When to Use
- Preparing a branch for a GitHub push or pull request
- Auditing the repo for unused files, stale dependencies, or exposed secrets
- Generating a commit message or PR description from a set of changes
- Verifying that `.env.example` matches the fields in `config.py`
- Reviewing a diff before merging

---

## Pre-Push Checklist

Before pushing to GitHub, verify:

1. **No secrets committed**
   - `.env` and any `*.key` files are in `.gitignore`
   - `.env.example` contains only placeholder values (not real keys)

2. **`.gitignore` is complete**
   - `**/__pycache__/`, `*.pyc` — Python bytecode
   - `node_modules/`, `dist/`, `.vite/` — Node build artifacts
   - `*.tsbuildinfo` — TypeScript incremental build info
   - `/.dist/` — Any project-level dist folders
   - `backend/.venv/` — Python virtual environment

3. **`backend/requirements.txt` vs actual imports**
   - Every listed package must be imported somewhere in `backend/app/`
   - Use grep to verify: for each dep, check `import <pkg>` or `from <pkg>` exists

4. **`backend/.env.example` vs `config.py`**
   - Every `Settings` field in `config.py` must have a matching entry in `.env.example`
   - No extra keys in `.env.example` that don't exist in `Settings`

5. **No root-level build artifacts**
   - `package-lock.json` at root (no root `package.json` means no root lockfile)
   - `tsconfig.tsbuildinfo` at project or frontend root

6. **README is current**
   - All endpoints in routers are listed in the README endpoint table
   - All environment variables match between README and `.env.example`

---

## Commit Message Format

```
<type>(<scope>): <short summary>

<body — what changed and why, bullet points>

<footer — breaking changes, closes issues>
```

Types: `feat`, `fix`, `refactor`, `style`, `docs`, `chore`, `test`, `perf`

Scopes for this project: `backend`, `frontend`, `market`, `stocks`, `economic`, `ui`, `deps`, `config`, `agents`

**Examples:**
```
feat(market): add animated ticker bar with indices, rates, sectors

- New GET /api/market/ticker-bar endpoint (MARKET_CACHE 5min)
- MarketSummaryBar rewritten with state-machine animation (show→pause→out)
- Indices/rates display static 12s; sectors scroll at 40px/s then pause
- Vertical slide-up transition between groups (700ms ease-in-out)
```

```
chore(deps): remove unused httpx from requirements.txt
```

---

## PR Description Template

```markdown
## Summary
<!-- One paragraph: what this PR does and why -->

## Changes
### Backend
- 

### Frontend
- 

### Config / Deps
- 

## Testing
- [ ] Backend: `cd backend && pytest`
- [ ] Frontend: `cd frontend && npm run test`
- [ ] Manual: verified in browser at localhost:5173

## Screenshots
<!-- Attach before/after if UI changed -->
```

---

## Dependency Audit Pattern

```bash
# For each dep in requirements.txt, check it's actually imported:
grep -r "import yfinance\|from yfinance" backend/app/
grep -r "import fredapi\|from fredapi" backend/app/
grep -r "import finnhub" backend/app/
grep -r "import requests" backend/app/
grep -r "import fastapi\|from fastapi" backend/app/
grep -r "import cachetools\|from cachetools" backend/app/
grep -r "import pydantic\|from pydantic" backend/app/
grep -r "import uvicorn" backend/app/
grep -r "import pandas\|from pandas\|import pd" backend/app/
grep -r "import numpy\|from numpy\|import np" backend/app/
```
