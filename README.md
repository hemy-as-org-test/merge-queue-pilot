# GitHub merge queue pilot

Two teams share a capacity of 10 units. Each edits a separate file, so Git can merge the edits cleanly even if the combined request is too large. The required check tests this business rule before the queue updates `main`. This is a synthetic demonstration, not an application or a deployment.

## 1. Prepare an isolated repository

Use a private repository owned by a GitHub Enterprise Cloud organization. A Copilot Business-only account does not guarantee this entitlement. Confirm permission to create the pilot, GitHub-hosted Linux runner access, permission to use `actions/checkout@v6`, and an independent reviewer with write access. Respect any existing enterprise rules.

Create an **empty** private repository called `hemy-queue-pilot` (no starter README). Extract the archive **outside any existing repository**. Open PowerShell in the extracted directory containing this README, not in your application checkout. Confirm the destination URL belongs to the new pilot before pushing. Replace `YOUR-ORG` below.

```powershell
Get-ChildItem -Force
git init -b main
git add -- .github allocations validate.mjs azure-pipelines.yml README.md
git status --short
git commit -m "Initialize isolated merge queue demo"
git remote add origin https://github.com/YOUR-ORG/hemy-queue-pilot.git
git remote -v
git push -u origin main
```

If your organization requires an approved initialization process, use that instead. No application files, deployment connections, environment variables or secrets are needed. The optional local check is `node validate.mjs` from this directory.

## 2. Register the check and configure main

In **Actions**, open `Queue pilot` for the initial push. Verify `pilot-capacity` passed with `Combined allocation: 0/10`. This is how GitHub discovers the check. If missing, check Actions settings and confirm `.github/workflows/validate.yml` is on `main`.

In **Settings > General**, allow squash merging. Go to **Settings > Rules > Rulesets > New ruleset > New branch ruleset**. Set enforcement to **Active** and target the default branch (`main`) only. Use no bypass actors for this exercise.

- Require a pull request, one approval, dismissal of stale approvals after new commits, and resolved conversations.
- Require the `pilot-capacity` status check from GitHub Actions. Do not add a separate strict up-to-date requirement for this queue experiment.
- Require merge queue. Choose squash, build concurrency **2**, only merge non-failing PRs **on**, minimum **1**, maximum **2** and a **10-minute** status timeout. Save the ruleset. Merge limits control merging, not how many builds run.
- If a merge queue setting is unavailable, check repository ownership, plan, permissions and organization restrictions. Do not substitute ordinary auto-merge for the queue.

## 3. Optional: connect a non-deploying Azure Pipeline

In a test Azure DevOps project, select **Pipelines > New pipeline > GitHub**. Use an approved Azure Pipelines GitHub App connection limited to the pilot. Select **Existing Azure Pipelines YAML file**, branch `main`, path `/azure-pipelines.yml`. Save and run once on `main` to establish a baseline. No Azure subscription service connection or release environment is needed.

The sample pipeline only logs the received main commit. It does not check out code or deploy. Confirm there is no PR/queue run, and compare the logged SHA after each merge to the matching GitHub `main` commit, not the PR head. This proves a handoff, not a release approval or a guarantee that post-merge Actions have finished.

## 4. Prove that the combination is rejected

In GitHub, browse `main` and edit `allocations/team-a.json`. Replace `0` with the number `6`. Commit to a **new branch** `feature/team-a` and open PR A targeting `main`. Do not queue it yet. Return to `main`, edit `allocations/team-b.json` to `6` on a different new branch `feature/team-b`, and open PR B. Use numbers, not quoted strings.

1. Verify both PRs pass independently with `6/10`. Ask the other reviewer to approve both.
2. Open both PRs in separate tabs. Select **Merge when ready** and confirm A, then immediately B. Do not bypass the queue. The sample waits 60 seconds on queue events only, so you can see both entries. This delay uses runner time.
3. Inspect **Actions** runs for `merge_group`. A should pass at `6/10`. A+B should fail at `12/10` even though the two PR checks passed. A should reach `main`; B must stay unmerged. If A merged before B entered, confirm the B candidate still included A. If the order reversed, swap the team labels.
4. After A lands, edit the existing B branch, reducing `6` to `4`. Wait for checks, refresh human approval and queue it again. Expect `10/10` and a successful merge. Verify final `main` contains `6` and `4`.

## 5. Test a burst separately

Remove the demo delay via a reviewed PR before measuring real checks. For a small scheduling experiment, create 10 independent PRs from the same `main`, each adding one distinct file `allocations/extra-01.json` through `allocations/extra-10.json` containing `0`. Have the PRs approved and queue them close together. Record queue wait, time from admission to merge, overlapping builds, failures, reruns and runner minutes. Compare concurrency 2 and 5 on equivalent bursts with new filenames.

This quick experiment demonstrates scheduling only. It does not measure 15-minute application throughput. For an approved representative pilot, run the actual validation on both `pull_request` and `merge_group`, remove the delay, adjust job and queue timeouts above the measured runtime plus waiting margin, and keep deployment separate. Do not use a single cancel-in-progress group for the entire queue. Only superseded runs on the same PR should be canceled.

After the pilot, disconnect the test pipeline and archive the pilot repository if no longer needed.

References: [GitHub merge queues](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue) | [Required checks](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/collaborating-on-repositories-with-code-quality-features/troubleshooting-required-status-checks) | [Azure Pipelines and GitHub](https://learn.microsoft.com/en-us/azure/devops/pipelines/repos/github?view=azure-devops)
