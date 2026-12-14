#!/usr/bin/env bun
// After `changeset version` bumps package.json, copy its version into VERSION,
// the file the generator stamps into every manifest, and regenerate.
import { spawnSync } from "node:child_process";

const { version } = await Bun.file("package.json").json();
await Bun.write("VERSION", `${version}\n`);
const gen = spawnSync("bun", ["tools/generate.mjs"], { stdio: "inherit" });
process.exit(gen.status ?? 1);
