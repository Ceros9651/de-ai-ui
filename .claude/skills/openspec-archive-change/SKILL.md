---
name: openspec-archive-change
description: Archive a completed change in the experimental workflow and open a pull request to main. Use when the user wants to finalize and archive a change after implementation is complete.
license: MIT
compatibility: Requires openspec CLI.
metadata:
  author: openspec
  version: "1.0"
  generatedBy: "1.5.0"
---

Archive a completed change in the experimental workflow.

**Store selection:** If the user names a store (a store is a standalone OpenSpec repo registered on this machine) or the work lives in one, run `openspec store list --json` to discover registered store ids, then pass `--store <id>` on the commands that read or write specs and changes (`new change`, `status`, `instructions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`). Other commands do not take the flag. Hints printed by commands already carry the flag; keep it on follow-ups. Without a store, commands act on the nearest local `openspec/` root.

**Input**: Optionally specify a change name. If omitted, check if it can be inferred from conversation context. If vague or ambiguous you MUST prompt for available changes.

**Steps**

1. **If no change name provided, prompt for selection**

   Run `openspec list --json` to get available changes. Use the **AskUserQuestion tool** to let the user select.

   Show only active changes (not already archived).
   Include the schema used for each change if available.

   **IMPORTANT**: Do NOT guess or auto-select a change. Always let the user choose.

2. **Check artifact completion status**

   Run `openspec status --change "<name>" --json` to check artifact completion.

   Parse the JSON to understand:
   - `schemaName`: The workflow being used
   - `planningHome`, `changeRoot`, `artifactPaths`, and `actionContext`: path and scope context
   - `artifacts`: List of artifacts with their status (`done` or other)

   **If any artifacts are not `done`:**
   - Display warning listing incomplete artifacts
   - Use **AskUserQuestion tool** to confirm user wants to proceed
   - Proceed if user confirms

3. **Check task completion status**

   Read the tasks file (typically `tasks.md`) to check for incomplete tasks.

   Count tasks marked with `- [ ]` (incomplete) vs `- [x]` (complete).

   **If incomplete tasks found:**
   - Display warning showing count of incomplete tasks
   - Use **AskUserQuestion tool** to confirm user wants to proceed
   - Proceed if user confirms

   **If no tasks file exists:** Proceed without task-related warning.

4. **Assess delta spec sync state**

   Use `artifactPaths.specs.existingOutputPaths` from status JSON to check for delta specs. If none exist, proceed without sync prompt.

   **If delta specs exist:**
   - Compare each delta spec with its corresponding main spec at `openspec/specs/<capability>/spec.md`
   - Determine what changes would be applied (adds, modifications, removals, renames)
   - Show a combined summary before prompting

   **Prompt options:**
   - If changes needed: "Sync now (recommended)", "Archive without syncing"
   - If already synced: "Archive now", "Sync anyway", "Cancel"

   If user chooses sync, use Task tool (subagent_type: "general-purpose", prompt: "Use Skill tool to invoke openspec-sync-specs for change '<name>'. Delta spec analysis: <include the analyzed delta spec summary>"). Proceed to archive regardless of choice.

5. **Perform the archive**

   Create an `archive` directory under `planningHome.changesDir` if it doesn't exist:
   ```bash
   mkdir -p "<planningHome.changesDir>/archive"
   ```

   Generate target name using current date: `YYYY-MM-DD-<change-name>`

   **Check if target already exists:**
   - If yes: Fail with error, suggest renaming existing archive or using different date
   - If no: Move `changeRoot` to the archive directory

   ```bash
   mv "<changeRoot>" "<planningHome.changesDir>/archive/YYYY-MM-DD-<name>"
   ```

6. **Create a pull request to main**

   Run this automatically after a successful archive. Invoking archive is the authorization to commit, push, and open the PR, so do not ask "create a PR?". Skip this step if the archive failed or was cancelled. If spec sync was requested, wait until it has finished.

   Run all `git` and `gh` commands in the repository that contains `planningHome.changesDir` (with `--store`, this is the store's repository).

   a. **Choose the branch**

      Run `git fetch origin main`, `git status --porcelain`, `git branch --show-current`, and `gh pr list --head "<current-branch>" --state all --json number,state,url,baseRefName,headRefOid`.

      - On `main`: `git switch -c "archive/<name>"`
      - Current branch has no open PR but has a merged one: `git switch -c "archive/<name>" --no-track origin/main` (uncommitted changes carry over). If the branch has commits after the merged PR's `headRefOid`, ask the user whether to include them (cherry-pick onto the new branch).
      - Otherwise: stay on the current branch.

      If `archive/<name>` already exists or the switch fails, stop and report. Do not force it.

   b. **Commit**

      The archive changes are: the old `changeRoot` (removed), the new archive directory, and any main specs under `openspec/specs/` updated for this change.

      If there are other uncommitted or already staged files, list them and use the **AskUserQuestion tool** to ask whether to include them in the PR (they may be the change's implementation) or leave them uncommitted. Never stage files that likely contain secrets.

      Stage only the chosen paths with `git add -A -- <paths>` (never a bare `git add -A` or `git add .`), then commit. Follow the repository's commit message convention, e.g. `docs: <name> の change をアーカイブする`. Do not bypass hooks.

   c. **Push and open the PR**

      Check `git log --oneline origin/main..HEAD` to see everything the PR will contain, then run `git push -u origin HEAD`.

      - If an open PR with base `main` already exists for this branch: do not create another. The push updates it; report its URL.
      - Otherwise: `gh pr create --base main --head "<branch>" --title "<title>" --body-file "<temp file outside the repository>"`

      Write the title and body in the language of the repository's recent PRs. Base them on the change's `proposal.md` (now in the archive directory) and the commits in `origin/main..HEAD`. The body covers: summary, changes, verification actually performed, and any archive warnings (incomplete artifacts/tasks, skipped sync). Do not claim checks that were not run.

   **If any command fails** (no `gh`, not authenticated, no remote, push rejected, etc.): keep the archive as is, report the error and the commands left to run. Never force push, and never merge the PR.

7. **Display summary**

   Show archive completion summary including:
   - Change name
   - Schema that was used
   - Archive location
   - Whether specs were synced (if applicable)
   - Pull request URL (or why it was not created)
   - Note about any warnings (incomplete artifacts/tasks)

**Output On Success**

```
## Archive Complete

**Change:** <change-name>
**Schema:** <schema-name>
**Archived to:** the archive path derived from `planningHome.changesDir`/YYYY-MM-DD-<name>/
**Specs:** ✓ Synced to main specs (or "No delta specs" or "Sync skipped")
**PR:** <pull-request-url> (base: main)

All artifacts complete. All tasks complete.
```

**Guardrails**
- Always prompt for change selection if not provided
- Use artifact graph (openspec status --json) for completion checking
- Don't block archive on warnings - just inform and confirm
- Preserve .openspec.yaml when moving to archive (it moves with the directory)
- Show clear summary of what happened
- After a successful archive, always create (or update) the PR to `main`; never force push or merge
- If sync is requested, use openspec-sync-specs approach (agent-driven)
- If delta specs exist, always run the sync assessment and show the combined summary before prompting
