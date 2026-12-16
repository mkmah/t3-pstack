# t3-pstack

## 1.1.0

### Minor Changes

- 7a553e2: Add the `control-ui` skill, which drives and inspects web and Electron UIs, and send `poteto-mode`'s UI checks to it. Electron apps go straight to the CDP harness. Fix three Codex installer bugs: `plugin/list` timeouts, installs rejected under `core.autocrlf=true`, and `disable` leaving a cache that blocked `update` and `doctor`. Merged from [chhoumann/t3-pstack](https://github.com/chhoumann/t3-pstack) 3.1.0 to 3.1.2, with `control-ui` ported by [repparw](https://github.com/repparw).

## 1.0.0

### Major Changes

- First release of mkmah/t3-pstack, a fork of [chhoumann/t3-pstack](https://github.com/chhoumann/t3-pstack) 3.0.0 that keeps itself in sync with upstream pstack. Versions start over at 1.0.0, so remove a chhoumann/t3-pstack install before installing this one.

  **Daily sync.** `.github/workflows/upstream-sync.yml` runs `tools/upstream-sync.mjs` every day. It moves each component to the newest cursor/plugins commit that touches it through `tools/sync.mjs`, restamps the upstream SHA in the notices, and writes a patch changeset that lists the upstream commits. When every changed plugin file is Markdown outside `hooks/` with an unchanged mode and the generator and tests pass, it commits to `main`. Anything else becomes one pull request on `sync/upstream`, and a sync that cannot run becomes an issue. No upstream code runs in a job that can push.

  **Releases through Changesets.** Each change adds a `.changeset/*.md` file. `.github/workflows/release.yml` keeps one "chore(release): version packages" pull request open that bumps the version and writes this changelog. Merging it tags `v<version>` and publishes the GitHub release.

  **Install source.** The installer, manifests, README, and skill links name `mkmah/t3-pstack`. The installer trusts a `t3-pstack` marketplace only from this repository or `--source`.

  Every license and notice from the earlier work is kept, and the fork adds its own copyright line. The release history before the fork is in [chhoumann/t3-pstack's CHANGES.md](https://github.com/chhoumann/t3-pstack/blob/main/CHANGES.md).
