# Git history (`git.history@1`)

Owner direction, 4 December 2026 (Phase 1, item 1.12). `git.history@1` draws the commit graph used
in version-control documentation: one lane per branch, commits in time order left to right,
branch-off and merge arrows between lanes, and tags. It is drawn history only: nothing reads a
repository.

## Elements and connectors

| Item | Drawn as |
|---|---|
| `object` | A commit: a dot on its branch's lane with its title below. The only element type, so `as` may be omitted (`element "Add readme"`). |
| `note` | A note beside the graph |
| `assoc` | A branch-off or merge arrow (open arrowhead at the target). The only connector type, so `as` may be omitted. |

## Commits (`metadata.x_git`)

| Field | Meaning |
|---|---|
| `branch` | The branch the commit is on. Without it, the commit is on the main branch. |
| `tag` | A tag, drawn as a label above the commit |

Commits are in source order. Each commit is joined to the previous commit on its branch
automatically. Lanes are ordered by the first appearance of each branch, the main branch first. Each
column is as wide as its commit's title, so titles never overlap.

The view option `main_branch` (projection option, default "main") names the main branch.

## Branch-offs and merges

Write a connector from the base commit to the first commit of a branch, and from a branch's tip to
the merge commit. A connector into the first commit of a branch is drawn down from the base and then
along the new lane (which is empty before that commit); any other connector is drawn along the source
lane and then across. A connector whose target comes before its source gives the warning
`SBN-GIT-ORDER`.

```
view "release" as "git.history@1"
    element "Add readme"
    element "Login form"
        with
            metadata
                x_git
                    branch "feature/login"
    element "Merge login"
        with
            metadata
                x_git
                    tag "v1.1"
    connect "Add readme" to "Login form"
    connect "Login form" to "Merge login"
```

## Not included

Reading a repository, commit hashes and dates, and rebase or cherry-pick marks.

Gallery example: `website/examples/basics/123-git-history.sbnd`.
