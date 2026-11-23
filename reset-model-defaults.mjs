// claude-model-reset - https://github.com/norro/claude-model-reset
// Restores default model + per-model effort in ~/.claude/settings.json, so a
// /model or /effort pick lasts one session instead of becoming the new default.
// Run as a Claude Code hook (ConfigChange, SessionEnd, SessionStart "startup").
// Edit DEFAULTS below - not via /model or /effort, which this script reverts.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const DEFAULTS = {
  model: "opus",
  modelSettings: {
    "claude-opus-5-5": { effortLevel: "medium" },
    "claude-sonnet-5-5": { effortLevel: "medium" },
  },
};

const file = join(homedir(), ".claude", "settings.json");
const settings = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
const changed = Object.keys(DEFAULTS).some(
  (k) => JSON.stringify(settings[k]) !== JSON.stringify(DEFAULTS[k]),
);
if (changed) {
  Object.assign(settings, DEFAULTS);
  writeFileSync(file, JSON.stringify(settings, null, 2) + "\n");
}
