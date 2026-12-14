# Changesets

Each pull request that changes what users get adds one file here with `bunx changeset`. It names the bump (`patch`, `minor`, or `major`) and one line for the changelog. On every push to `main`, `.github/workflows/release.yml` opens or updates the "chore(release): version packages" pull request, which deletes these files, bumps the version, and writes `CHANGELOG.md`. Merging that pull request tags `v<version>` and publishes the GitHub release.

The daily upstream sync writes its own changeset, `upstream-<sha>.md`.
