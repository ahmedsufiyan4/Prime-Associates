# Git workflow

```
feature/* ──rebase + merge──▶ develop (staging) ──fast-forward──▶ main (production)
```

- `main` is production. Nobody commits or merges into it directly.
- `develop` is staging. All work lands here first.
- Feature branches come off `develop` and are short-lived.

## 1. Start work

```sh
git fetch origin
git switch -c feature/<short-name> origin/develop
```

Use the `feature/`, `fix/` or `chore/` prefix.

## 2. Keep your branch up to date

Rebase, don't merge:

```sh
git fetch origin
git rebase origin/develop
git push --force-with-lease
```

## 3. Open a PR into `develop`

```sh
gh pr create --base develop
```

The **PR checks** workflow fails if the branch is behind `develop` or contains merge commits. Fix either one with step 2.

Merge with **Rebase and merge**. Don't use "Create a merge commit" or "Squash and merge". Delete the branch afterwards.

## 4. Promote `develop` to `main`

When `develop` is ready to ship, fast-forward `main` to it. Don't open a PR into `main`: GitHub's merge button never fast-forwards, and the PR checks block it.

**GitHub UI:** Actions → **Promote develop to main** → Run workflow.

**CLI:**

```sh
gh workflow run promote.yml
```

**Plain git** (fails safely if a fast-forward isn't possible):

```sh
git fetch origin
git push origin origin/develop:main
```

The push to `main` triggers the production deployment.

## Hotfixes

Hotfixes follow the same path: branch off `develop`, PR into `develop`, promote. Committing to `main` directly breaks the fast-forward for everyone.
.
