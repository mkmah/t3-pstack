#!/usr/bin/env bun
// After `changeset version` bumps package.json, copy its version into VERSION,
// the file the generator stamps into every manifest, and into the README's
// pinned installer command, then regenerate.
import { spawnSync } from "node:child_process";

const { version } = await Bun.file("package.json").json();
await Bun.write("VERSION", `${version}\n`);

const pin = /(npx -y github:mkmah\/t3-pstack#v)[^\s`]+/;
const readme = await Bun.file("README.md").text();
if (!pin.test(readme)) throw new Error("README.md has no pinned installer command to stamp");
await Bun.write("README.md", readme.replace(pin, (_, command) => command + version));

const gen = spawnSync("bun", ["tools/generate.mjs"], { stdio: "inherit" });
process.exit(gen.status ?? 1);
