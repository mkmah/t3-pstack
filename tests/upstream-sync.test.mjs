import { describe, expect, test } from "bun:test";
import { riskOf } from "../tools/upstream-sync.mjs";

describe("upstream sync risk", () => {
  test("skill and agent Markdown ships without a person", () => {
    expect(riskOf("plugins/pstack/skills/no-prose/SKILL.md")).toBeNull();
    expect(riskOf("plugins/pstack/agents/poteto-agent.md")).toBeNull();
    expect(riskOf("tools/upstream.json")).toBeNull();
  });

  test("code, hooks, and files outside the plugin need a person", () => {
    expect(riskOf("plugins/pstack/skills/statechart/scripts/backends/cfg.ts")).toBe("not Markdown");
    expect(riskOf("plugins/pstack/skills/poteto-mode/scripts/bun.lock")).toBe("not Markdown");
    expect(riskOf("plugins/pstack/hooks/session-start-context.md")).toBe("session hook");
    expect(riskOf("tools/sync.mjs")).toBe("outside the plugin tree");
  });
});
