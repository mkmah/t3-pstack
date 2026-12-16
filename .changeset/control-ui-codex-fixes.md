---
"t3-pstack": minor
---

Add the `control-ui` skill, which drives and inspects web and Electron UIs, and send `poteto-mode`'s UI checks to it. Electron apps go straight to the CDP harness. Fix three Codex installer bugs: `plugin/list` timeouts, installs rejected under `core.autocrlf=true`, and `disable` leaving a cache that blocked `update` and `doctor`. Merged from [chhoumann/t3-pstack](https://github.com/chhoumann/t3-pstack) 3.1.0 to 3.1.2, with `control-ui` ported by [repparw](https://github.com/repparw).
