# AudioSeva

## Repository layout

- Independent projects share one Firebase project; there is no root npm workspace. Run npm commands from the relevant project directory.
- Subproject-specific agent instructions live in that subproject's `AGENTS.md`. OpenCode discovers them when working inside the subproject.

## Working conventions

- **Worktrees:** Do every change in a separate git worktree on a task branch; keep the primary checkout on `master` untouched. If a session already runs in a worktree, continue there. A newly created worktree may be on a detached HEAD: create and switch to the task branch (`git switch -c <task-branch>`) immediately after creating the worktree, before editing or committing. After creating a worktree, move the session into it before editing. Name worktrees and branches after the task, and remove worktrees after merging.
- **Commit messages:** Write concise imperative subject lines. Do not use semantic-commit prefixes such as `feat:`, `fix:`, or `docs:`.
- **Node.js:** Do not add `engines` to project `package.json` files. CI builds with the latest Node.js LTS, and the Cloud Functions runtime is selected in `firebase.json` (`functions.runtime`).

## CI and deployment

- CI and deployment workflows live in `.github/workflows/`. CI runs per affected subproject, selected by `.github/path-filters.yml`; check the relevant workflow for exact commands and triggers.
- Production deployment is triggered manually via GitHub Actions.

## Agent skills

### Issue tracker

Issues and specs live as markdown files under `.scratch/`. See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context layout: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
