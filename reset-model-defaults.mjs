// agent-model-reset - https://github.com/norro/agent-model-reset
// Restores default model + effort/mode in ~/.claude/settings.json (default) or
// ~/.gemini/antigravity-cli/settings.json (--agy), so a /model, /effort, or
// mode pick lasts one session instead of becoming the new default.
// Edit CLAUDE_DEFAULTS or AGY_DEFAULTS below - not via /model or /effort.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";

const CLAUDE_DEFAULTS = {
  model: "opus",
  modelSettings: {
    "claude-opus-5-5": { effortLevel: "medium" },
    "claude-sonnet-5-5": { effortLevel: "medium" },
  },
};

const AGY_DEFAULTS = {
  model: "Gemini 4 Hydrogen (Medium)",
  agentMode: "accept-edits",
};

function resetFile(file, defaults) {
  const settings = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : {};
  const changed = Object.keys(defaults).some(
    (k) => JSON.stringify(settings[k]) !== JSON.stringify(defaults[k]),
  );
  if (changed) {
    Object.assign(settings, defaults);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, JSON.stringify(settings, null, 2) + "\n", { mode: 0o600 });
  }
}

function isCliTranscript(transcriptPath, home) {
  if (typeof transcriptPath !== "string" || !transcriptPath || !isAbsolute(transcriptPath)) {
    return false;
  }
  const cliBrainDir = resolve(home, ".gemini", "antigravity-cli", "brain");
  const rel = relative(cliBrainDir, resolve(transcriptPath));
  return rel !== "" && rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel);
}

function isConfirmedAgyCliEvent(home) {
  let payload;
  try {
    const raw = readFileSync(0, "utf8").trim();
    if (!raw) return false;
    payload = JSON.parse(raw);
  } catch {
    return false;
  }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return false;
  }
  return isCliTranscript(payload.transcriptPath, home);
}

const home = homedir();
if (process.argv.includes("--agy")) {
  if (isConfirmedAgyCliEvent(home)) {
    resetFile(join(home, ".gemini", "antigravity-cli", "settings.json"), AGY_DEFAULTS);
  }
  process.stdout.write("{}\n");
} else {
  resetFile(join(home, ".claude", "settings.json"), CLAUDE_DEFAULTS);
}
