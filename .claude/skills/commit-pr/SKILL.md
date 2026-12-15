---
name: commit-pr
description: Commit the current changes and open a pull request safely, following this project's git flow.
disable-model-invocation: true
---

# Commit and raise a PR

Stop and tell the user if any step fails. Never skip a step.

1. **Branch check**: run `git branch --show-current`.
   If it is `main`, stop and ask the user for a branch name
   (`feat/...`, `fix/...`, `docs/...`), then `git checkout -b <name>`.

2. **Quality check**: run `npm test` and `npm run typecheck`.
   If either fails, stop and show the error. Do not commit.

3. **Review changes**: run `git status` and `git diff`.
   - Never stage `.env`, `node_modules`, `dist` or any file with an API key.
   - Show the user the list of files to commit and wait for "yes".

4. **Stage**: `git add` only the listed files, by name. Never `git add .`.

5. **Commit**: use a prefix: `feat:`, `fix:`, `test:`, `docs:` or `refactor:`.
   Short, lowercase summary in present tense, e.g. `feat: add follow-up memory to chat`.

6. **Push**: `git push -u origin <branch>`.

7. **Open the PR**: `gh pr create --base main --title "<commit message>" --body "<what changed and why>"`.
   If `gh` is not installed, give the link:
   `https://github.com/Bhanug-Software/devdocs-mcp/compare/<branch>?expand=1`

8. **Report**: show the PR link. Never merge it. The user reviews and squash merges.
