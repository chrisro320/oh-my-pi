# Lessons

| Key | When | Action | Source | Pin |
|---|---|---|---|---|
| reporting.dirty-baseline | A report compares `base_commit..WT` and includes pre-existing uncommitted work. An unfiltered report swept up 218 files from other tasks and had to be redone. | List paths modified by the current task before collecting. Filter collected results before rendering. If a file also has earlier changes, disclose the comparison limit; do not claim the entire file diff as current work or fabricate its earlier state. | `~/.omp/agent/skills/oil-diff/scripts/collect_diff.py` (`--range` covers the whole tree and has no path selector); `~/.omp/agent/skills/tasks/scripts/tasks.py` (`report` range) | no |
| upgrades.scope-and-stop-loss | An upgrade grows beyond porting the patches that fail to apply. | Run only `bash patches/upgrade.sh <version>`; after a second failed fix on the same spot, stop for the user. Report time and cost per stage. | `.tasks/stage/11-13-omp-18200-upgrade` | yes |
