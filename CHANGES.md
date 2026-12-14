# CHANGES

Releases of mkmah/t3-pstack. The history before the fork, chhoumann/t3-pstack 0.x through 3.0.0, is in [CHANGES-chhoumann.md](CHANGES-chhoumann.md).

## 1.0.0 - Fork of chhoumann/t3-pstack 3.0.0 with a daily upstream sync

This first release forks [chhoumann/t3-pstack](https://github.com/chhoumann/t3-pstack) 3.0.0 as mkmah/t3-pstack and makes it sync itself with upstream pstack.

**Daily sync.** `.github/workflows/upstream-sync.yml` runs `tools/upstream-sync.mjs` every day. The script moves each component to the newest cursor/plugins commit that touches it through `tools/sync.mjs`, bumps the patch version, writes the CHANGES.md entry, and restamps the upstream SHA in the notices. It ships a sync on its own only when every changed plugin file is Markdown outside `hooks/` with an unchanged mode and the generator and tests pass. Anything else becomes one pull request on `sync/upstream`, and a sync that cannot run becomes an issue. No upstream code runs in a job that can push.

**Releases.** `.github/workflows/release.yml` tags and releases any VERSION on `main` that has no tag, such as after a merged sync pull request.

**Install source.** The installer, manifests, README, and skill links name `mkmah/t3-pstack`. The installer trusts a `t3-pstack` marketplace only from this repository or `--source`, so an install from chhoumann/t3-pstack needs `npx -y github:mkmah/t3-pstack install` once to move over.

Every license and notice from the earlier work is kept. The fork adds its own copyright line.
