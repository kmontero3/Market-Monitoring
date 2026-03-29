# Community Skills Reference

This file documents all community skills identified for the Market Monitor project.
Custom skills (react-component, fastapi-endpoint, testing-strategy, api-docs) are already
installed in `.github/skills/`. The skills below are third-party.

## How Community Skills Work in This Environment

This project uses **GitHub Copilot in VS Code**, not Anthropic's Claude Code CLI.
- `claude skill install ...` — **does NOT work here** (that's the Claude Code CLI)
- `npx skills add <org/repo>` — **works** for repos that follow the [Agent Skills spec](https://agentskills.io/) (planning-with-files, vercel-labs/agent-skills)
- **Manual clone** — works for all repos; copy the `SKILL.md` into `.github/skills/<name>/SKILL.md`
- **MCP server** — for tools like AccessLint's contrast checker, configure in VS Code MCP settings

Skills placed in `.github/skills/<name>/SKILL.md` are automatically picked up by GitHub Copilot agents when registered in the `<skills>` section of `.github/copilot-instructions.md`.

---

## Recommended Install Priority

| Priority | Skill | Install Method | Status |
|---|---|---|---|
| High | Vercel React Best Practices | `npx skills add` | See below |
| High | Vercel Web Design Guidelines | `npx skills add` | See below |
| High | Vercel Composition Patterns | `npx skills add` | See below |
| High | Planning with Files | `npx skills add` | See below |
| High | AccessLint (MCP) | `npx @accesslint/mcp` | MCP server |
| Medium | GitHub PR Review | Manual clone | See below |
| Medium | Snyk Studio Recipes | Manual installer | See below |
| Low | Anthropic Financial Modeling Suite | Manual clone | Not on Agent Skills spec |
| Low | Claude Equity Research | Manual clone | Not verified public |
| Low | UI/UX Pro Max | Manual clone | Not on Agent Skills spec |
| Low | K-Dense AI Scientific Skills | Manual clone | Not verified public |
| Low | Claude Data Analysis | Manual clone | Not verified public |
| Low | Claude Agentic Framework | Manual clone | Not verified public |

---

## Agent Skills (npx install — works in VS Code + GitHub Copilot)

### 1. Vercel React Best Practices + Composition Patterns + Web Design Guidelines ⭐
- **Source**: Vercel (official) — `vercel-labs/agent-skills` (24k stars)
- **Includes**: `react-best-practices`, `composition-patterns`, `web-design-guidelines`, `react-native-guidelines`, `vercel-deploy-claimable`
- **Use in project**: Frontend agent — React component patterns, WCAG auditing, Tailwind layout
- **Install** (installs all skills from the repo into `.github/skills/`):
  ```powershell
  cd "c:\Users\13372\OneDrive\Desktop\apps\Market Monitoring\Market-Monitoring"
  npx skills add vercel-labs/agent-skills
  ```

### 2. Planning with Files ⭐
- **Source**: OthmanAdi (17.5k stars) — `OthmanAdi/planning-with-files`
- **Purpose**: Persistent markdown planning — task_plan.md / findings.md / progress.md pattern
- **Use in project**: Coordinator agent — prevents goal drift on multi-step tasks
- **Install** (installs into `.github/skills/` for this project):
  ```powershell
  cd "c:\Users\13372\OneDrive\Desktop\apps\Market Monitoring\Market-Monitoring"
  npx skills add OthmanAdi/planning-with-files --skill planning-with-files
  ```
  Or globally (available in all your projects):
  ```powershell
  npx skills add OthmanAdi/planning-with-files --skill planning-with-files -g
  ```

---

## MCP Server (configure in VS Code settings)

### 3. AccessLint ⭐
- **Source**: AccessLint (official) — `AccessLint/claude-marketplace`
- **Purpose**: WCAG contrast ratio calculation, color pair analysis, accessible color suggestions
- **Use in project**: Accessibility agent — programmatic contrast checking for Tailwind color classes
- **Install** (add to VS Code `settings.json` → `mcp.servers`):
  ```json
  {
    "mcp": {
      "servers": {
        "accesslint": {
          "command": "npx",
          "args": ["-y", "@accesslint/mcp"]
        }
      }
    }
  }
  ```
  MCP tools provided: `calculate_contrast_ratio`, `analyze_color_pair`, `suggest_accessible_color`

---

## Manual Clone (Claude Code-specific plugins — extract SKILL.md manually)

These repos use the Claude Code Plugin format, not the Agent Skills spec. Extract the SKILL.md and place it in `.github/skills/<name>/SKILL.md`.

### 4. GitHub PR Review
- **Source**: `aidankinzett/claude-git-pr-skill` (13 stars)
- **Purpose**: Structured PR review with pending reviews, code suggestions, approval workflow
- **SKILL.md path in repo**: `github-pr-review/skills/github-pr-review/SKILL.md`
- **Install**:
  ```powershell
  git clone https://github.com/aidankinzett/claude-git-pr-skill.git $env:TEMP\claude-git-pr-skill
  New-Item -ItemType Directory -Force -Path ".github\skills\github-pr-review"
  Copy-Item "$env:TEMP\claude-git-pr-skill\github-pr-review\skills\github-pr-review\SKILL.md" ".github\skills\github-pr-review\SKILL.md"
  Remove-Item -Recurse -Force $env:TEMP\claude-git-pr-skill
  ```

### 5. Snyk Studio Recipes
- **Source**: `snyk/studio-recipes` — security scanning rules, hooks, commands
- **Use in project**: DevOps agent — dependency vulnerability scanning
- **Requires**: Snyk account + `snyk auth` or `SNYK_TOKEN` env var
- **Install**: Use their installer script (clone first, then run):
  ```powershell
  git clone https://github.com/snyk/studio-recipes.git $env:TEMP\snyk-studio-recipes
  # Review installer/README.md before running
  # Then follow manual copy instructions for the specific directives you need
  ```

---

## Not Available / Unverified

The following skills were identified during planning but could not be verified as public Agent Skills-spec repos. They may exist only in private registries or may need to be written manually as SKILL.md files:

| Skill | Status |
|---|---|
| Anthropic Financial Modeling Suite | ✅ Replaced by custom `.github/skills/financial-modeling/SKILL.md` |
| Claude Equity Research | ✅ Replaced by custom `.github/skills/equity-research/SKILL.md` |
| Claude Data Analysis | ✅ Replaced by custom `.github/skills/financial-data-analysis/SKILL.md` |
| K-Dense AI Scientific Skills | Skipped — quantitative content covered by financial-modeling + financial-data-analysis skills |
| Claude Code Plugins Plus | Skipped — low value, no specific content for this project |
| Claude Agentic Framework | Skipped — coordinator agent covers orchestration patterns |
| Anthropic frontend-design | Skipped — covered by installed Vercel web-design-guidelines skill |
| UI/UX Pro Max | Skipped — covered by installed Vercel web-design-guidelines skill |

---

## Notes

### Registering installed skills in GitHub Copilot
After installing, register new skills by adding a `<skill>` entry to the `<skills>` section of `.github/copilot-instructions.md`:

```xml
<skill>
<name>react-best-practices</name>
<description>Triggers: React component, Next.js, performance, bundle size, data fetching, re-renders.</description>
<file>c:\...\Market-Monitoring\.github\skills\react-best-practices\SKILL.md</file>
</skill>
```

### Security note
Only install skills from verified sources. The skills above are from Vercel, AccessLint, Snyk, and audited community maintainers. Avoid installing skills from unknown authors.
