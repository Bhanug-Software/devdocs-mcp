---
name: after-merge
description: After a PR is squash merged on GitHub, switch to main, pull it and delete the old branch.
disable-model-invocation: true
---

# Clean up after a merged PR

Stop and tell the user if any step fails. Never skip a step.

1. **Find the branch**: run `git branch --show-current`.
   If it is already `main`, ask the user which branch to clean up.

2. **Check it's really merged**: run `gh pr view <branch> --json state,url`.
   If `state` is not `MERGED`, stop. Tell the user to merge the PR first.

3. **Check nothing is unsaved**: run `git status --short --untracked-files=no`.
   If anything shows, stop and show it. Do not switch branches.
   (New untracked files are fine: they move with you to main.)

4. **Go to main and update it**:
   `git checkout main`, then `git pull`.

5. **Delete the old branch**:
   - `git branch -D <branch>` (`-D` is needed because squash merge makes a new commit;
     safe here because step 2 confirmed the PR is merged)
   - `git fetch --prune` (removes the deleted remote branch from your list)

6. **Report**: show the latest commit on main (`git log --oneline -1`)
   and confirm the branch is gone.
