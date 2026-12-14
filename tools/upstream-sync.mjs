#!/usr/bin/env bun
// Move every component to upstream's newest commit and decide whether the
// result may ship without a person.
//
//   bun tools/upstream-sync.mjs --clone <upstream clone> [--report <file>]
//
// The daily workflow runs it on a clean checkout of main. It converges: a run
// on a tree already at upstream's newest commit for the synced paths decides
// `noop` and writes nothing, and a second run after a crash starts from main
// again, so nothing a previous run left behind matters.
//
// Decisions, printed as `decision=<value>` and appended to $GITHUB_OUTPUT:
//
//   noop    every pin already names the newest upstream commit that touches a
//           synced path
//   merge   tools/sync.mjs succeeded for every component, wrote no conflict,
//           the generator passed, and every changed plugin file is Markdown
//           outside hooks/ with an unchanged mode
//   hold    the sync succeeded but needs a person: a conflict, a generator
//           failure, or a change to code, hooks, manifests, or a file mode
//   failed  tools/sync.mjs failed for a component; the tree is restored
//
// On merge and hold it bumps VERSION's patch, writes the CHANGES.md entry,
// restamps the upstream SHA in the notice files, and runs the generator.

import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};
const clone = flag("--clone");
const reportPath = flag("--report");

const git = (...a) => execFileSync("git", a, { encoding: "utf8" }).trim();
const up = (...a) => git("-C", clone, ...a);
const read = (path) => readFileSync(path, "utf8");

// Files sync.mjs or this script rewrite on every sync, which say nothing about
// whether upstream's change is safe to ship unreviewed.
const BOOKKEEPING = new Set([
  "tools/upstream.json",
  "VERSION",
  "CHANGES.md",
  "README.md",
  "NOTICE.md",
  "NOTICE-skills.md",
  "package.json",
  ".claude-plugin/marketplace.json",
  "plugins/pstack/.claude-plugin/plugin.json",
  "plugins/pstack/.codex-plugin/plugin.json",
  "plugins/pstack/.antigravity-plugin/plugin.json",
  "plugins/pstack/skills/poteto-mode/references/licenses/NOTICE.md",
]);

export function riskOf(path) {
  if (BOOKKEEPING.has(path)) return null;
  if (!path.startsWith("plugins/pstack/")) return "outside the plugin tree";
  if (path.startsWith("plugins/pstack/hooks/")) return "session hook";
  if (!path.endsWith(".md")) return "not Markdown";
  return null;
}

function output(fields) {
  const lines = Object.entries(fields).map(([k, v]) => `${k}=${v}`);
  for (const line of lines) console.log(line);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, lines.join("\n") + "\n");
}

function restore() {
  git("checkout", "--", ".");
  git("clean", "-fdq");
}

function main() {
  if (!clone) {
    console.error("usage: bun tools/upstream-sync.mjs --clone <upstream clone> [--report <file>]");
    process.exit(2);
  }
  if (git("status", "--porcelain")) throw new Error("the working tree must be clean before a sync");

  const upstream = JSON.parse(read("tools/upstream.json"));
  const components = Object.entries(upstream.components);
  const paths = components.map(([, spec]) => spec.upstreamPath);
  const target = up("log", "-1", "--format=%H", "HEAD", "--", ...paths);
  const pins = [...new Set(components.map(([, spec]) => spec.sha))];

  const behind = (sha) => sha !== target && spawnSync("git", ["-C", clone, "merge-base", "--is-ancestor", target, sha]).status !== 0;
  if (!components.some(([, spec]) => behind(spec.sha))) {
    output({ decision: "noop", target });
    return;
  }

  const log = [];
  for (const [name, spec] of components) {
    if (!behind(spec.sha)) continue;
    const run = spawnSync("bun", ["tools/sync.mjs", name, target, "--clone", clone], { encoding: "utf8" });
    log.push(`### ${name}\n\n\`\`\`text\n${(run.stdout + run.stderr).trim()}\n\`\`\``);
    if (run.status !== 0) {
      restore();
      writeReport({ decision: "failed", target, pins, reasons: [`tools/sync.mjs failed for ${name}`], log, files: [] });
      output({ decision: "failed", target });
      return;
    }
  }

  const reasons = [];
  if (log.some((entry) => entry.includes("needs a human:"))) reasons.push("conflict markers to resolve");

  const status = execFileSync("git", ["status", "--porcelain", "-z", "--untracked-files=all"], { encoding: "utf8" });
  const files = status.split("\0").filter(Boolean).map((entry) => entry.slice(3));
  for (const path of files) {
    const why = riskOf(path);
    if (why) reasons.push(`${path}: ${why}`);
  }
  for (const line of git("diff", "--summary").split("\n")) {
    if (line.includes("mode change")) reasons.push(`file mode: ${line.trim()}`);
  }

  const version = bump(read("VERSION").trim());
  writeFileSync("VERSION", version + "\n");
  restampNotices(pins, target);
  writeChanges(version, pins, target, files);

  const gen = spawnSync("bun", ["tools/generate.mjs"], { encoding: "utf8" });
  if (gen.status !== 0) reasons.push(`generator failed:\n${(gen.stdout + gen.stderr).trim()}`);

  const decision = reasons.length ? "hold" : "merge";
  writeReport({ decision, target, pins, reasons, log, files });
  output({ decision, target, version });
}

function bump(version) {
  const [major, minor, patch] = version.split("-")[0].split(".").map(Number);
  return `${major}.${minor}.${patch + 1}`;
}

function restampNotices(pins, target) {
  for (const path of ["README.md", "NOTICE.md", "NOTICE-skills.md"]) {
    let text = read(path);
    for (const pin of pins) text = text.replaceAll(pin, target).replaceAll(pin.slice(0, 7), target.slice(0, 7));
    writeFileSync(path, text);
  }
}

function upstreamCommits(pins, target) {
  const paths = Object.values(JSON.parse(read("tools/upstream.json")).components).map((s) => s.upstreamPath);
  const from = pins.length === 1 ? pins[0] : up("merge-base", ...pins);
  return up("log", "--format=%h %s", `${from}..${target}`, "--", ...new Set(paths))
    .split("\n")
    .filter(Boolean);
}

function writeChanges(version, pins, target, files) {
  const commits = upstreamCommits(pins, target);
  const plugin = files.filter((f) => f.startsWith("plugins/pstack/") && !BOOKKEEPING.has(f));
  const entry = [
    `## ${version} - Sync upstream pstack to ${target.slice(0, 7)}`,
    "",
    `The daily sync moved every component from cursor/plugins \`${pins.map((p) => p.slice(0, 7)).join("`, `")}\` to \`${target.slice(0, 7)}\`.`,
    "",
    "Upstream commits:",
    "",
    ...commits.map((c) => `- ${c.replace(/^(\S+)/, "`$1`")}`),
    "",
    `Plugin files changed: ${plugin.length}.`,
    "",
  ].join("\n");
  const changes = read("CHANGES.md");
  const at = changes.indexOf("\n## ");
  writeFileSync("CHANGES.md", changes.slice(0, at + 1) + entry + "\n" + changes.slice(at + 1));
}

function writeReport({ decision, target, pins, reasons, log, files }) {
  if (!reportPath) return;
  const body = [
    `Decision: **${decision}**. Upstream \`${pins.map((p) => p.slice(0, 7)).join("`, `")}\` → \`${target.slice(0, 7)}\`.`,
    "",
    reasons.length ? "## Needs a person\n\n" + reasons.map((r) => `- ${r}`).join("\n") : "Nothing needs a person.",
    "",
    files.length ? "## Changed files\n\n" + files.map((f) => `- \`${f}\``).join("\n") : "",
    "",
    "## Sync output",
    "",
    ...log,
  ].join("\n");
  writeFileSync(reportPath, body + "\n");
}

if (import.meta.main) main();
