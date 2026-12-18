# Decisions

Newest first.

## 2026-12-18 - Add Antigravity CLI (`agy`) support via `--agy` flag

Extended `reset-model-defaults.mjs` with `--agy` instead of adding a second
script, hooked into `~/.gemini/config/hooks.json` on `Stop` and
`SessionStart`.

**Why:** Keeps the repo's "one Node ESM script, no dependencies" rule intact
while remaining backwards-compatible for Claude Code callers. Antigravity hooks
only support `SessionStart`, `PreInvocation`, `PostInvocation`, `PreToolUse`,
`PostToolUse`, and `Stop` (no `ConfigChange` or `SessionEnd`), so `Stop` does
the main work after each turn and `SessionStart` serves as fallback. Checking
`transcriptPath` for `antigravity-cli` avoids touching CLI settings when global
hooks fire from the Antigravity desktop app.
**Known limitation:** `SessionStart` runs after `agy` has already loaded
`settings.json`, so quitting immediately after `/model` without running a turn
leaves the next session on the temporary pick before resetting the file. The
Antigravity desktop app keeps model picks in internal protobuf/app state
(`antigravity_state.pbtxt`), which a hook cannot reliably reset.

## 2026-12-14 - Typed /model in the panel: documented gap, no fix yet

Retest on Claude Code 2.1.346: after a typed `/model sonnet` in the VS Code
panel, `settings.json` kept `sonnet` with no ConfigChange reset, and a new
session opened next started on Sonnet. The file was on the default again
shortly after. Documented as a known gap with a workaround instead of
changing the script.

**Why:** The cause is not confirmed. Likely candidates: Claude Code fires no
ConfigChange for its own save, and the SessionStart reset runs after the new
session has read its model; or a second, account-side store (#114352). A
script change should wait until one of them is confirmed.

## 2026-12-14 - Hook stays unchanged after Claude Code 2.1.346 (partly superseded by the entry above)

Checked Claude Code 2.1.331-2.1.346: the VS Code panel still saves model and
effort picks as defaults, and no setting turns that off. 2.1.345 made a typed
`/model <name>` in the panel save too, so the hook matters more. 2.1.341
fixed Claude Code undoing another program's edit to `settings.json`. A new
report ([#114352](https://github.com/anthropics/claude-code/issues/114352))
says the panel keeps an account-wide model pick server-side that overrides
`settings.json`; it did not reproduce here (new session started on the
default after a switch).

**Why:** No upstream change replaces the hook, and the one open report
contradicts the verified behavior. Codex was not retested on 26.1209.
The claim that the hook reverts a typed `/model` was wrong; see the entry
above.

## 2026-12-02 - Race limitation: Claude Code's own save fixed upstream

Claude Code's stale-snapshot rewrite of `settings.json`
([#93742](https://github.com/anthropics/claude-code/issues/93742)) was
closed as fixed in 2.1.323. The script's own read-modify-write window stays
as described in the 2026-11-23 entry, and still isn't worth file locking.

**Why:** The 2026-11-23 entry cited #93742 as Claude Code having the same
race. That no longer holds for Claude Code 2.1.323 and later.

## 2026-11-23 - Permission mode via settings, no hook

Claude Code starts new conversations in the mode from the VS Code setting
`claudeCode.initialPermissionMode`. Codex gets "Approve for me" as its config
default (`approvals_reviewer = "auto_review"`). For Codex, the sticky
dropdown pick is documented as a known limitation.

**Why:** The Claude Code extension saves the last picked mode in its VS Code
state, and the setting takes precedence over it, so one line of config is
enough. The Codex extension saves every pick per host and prefers it over
`config.toml`. That state lives in VS Code's extension storage, which a hook
can't reliably edit while VS Code runs.
**Alternatives considered:** `permissions.defaultMode` in
`~/.claude/settings.json` alone (the extension's saved pick overrides it); a
script that clears the Codex extension state (VS Code would overwrite it
from memory).

## 2026-11-23 - Scope: Claude Code and Codex in VS Code

The repo claims only what was developed and tested: both agents as VS Code
extensions. The README marks standalone clients (CLIs, desktop apps) as
untested.

**Why:** All verification ran in VS Code. The ConfigChange hook exists
because VS Code sessions stay open, and the Codex notes describe the
extension's picker. Saying "works everywhere" would be a guess.

## 2026-11-23 - Cover Claude Code and Codex in one repo

The repo is named `agent-model-reset`. Claude Code gets a hook, and Codex gets
a config snippet plus its VS Code behavior notes.

**Why:** Both are coding agents with the same goal: defaults stay the
defaults, and overrides stay temporary. Codex needs no reset code, because
in-chat picks in its VS Code extension stay in that chat. It still needs the
right config and one gotcha documented (a running extension keeps its old
settings after a config edit).
**Alternatives considered:** a Claude-only repo (the Codex half would have no
home).

## 2026-11-23 - Publish as a small public GitHub repo

Published as `norro/agent-model-reset` under MIT, as one script plus a README.
No installer and no npm package.

**Why:** Many users report the problem in Claude Code issues, but there's no
published hook-based fix. Installing it is a copy and a settings merge, and an
installer would add more code than the fix itself.
**Alternatives considered:** a gist plus issue comments (cheaper, but harder
to find and to version); an npm package (more maintenance than the script is
worth).

## 2026-11-23 - Defaults are a constant in the script

`DEFAULTS` sits at the top of `reset-model-defaults.mjs`.

**Why:** It's one place to edit, with no config file to find or parse. Claude
Code's own settings can't hold it, because those are what get overwritten.

## 2026-11-23 - Reset via three hooks: ConfigChange, SessionEnd, SessionStart "startup"

ConfigChange does the main work. SessionEnd and SessionStart `startup` are
fallbacks.

**Why:** SessionEnd alone failed. VS Code sessions stay open for a long time,
so a saved pick stayed in the file and the next session read it. ConfigChange
fires right after `/model` or `/effort` saves, so the file is back on defaults
before any other session starts. The SessionStart fallback catches changes
made while hooks didn't run. The script writes only when something differs.
So if ConfigChange fires again on the script's own write, the second run
changes nothing and the loop ends.

## 2026-11-23 - Reset per-model `modelSettings`, not top-level `effortLevel`

The script restores `model` and the per-model `modelSettings.<id>.effortLevel`.

**Why:** Current models read effort from `modelSettings` and ignore a
top-level `effortLevel` in user settings. `/effort` and the model picker
write `modelSettings`.

## 2026-11-23 - Rejected: environment variables and managed settings

**Why:**
- `ANTHROPIC_MODEL` covers the model but not effort.
- `CLAUDE_CODE_EFFORT_LEVEL` outranks `/effort`, so you can no longer change
  effort within a session.
- Managed settings need admin rights, and a top-level `effortLevel` there
  applies to every model.

The hook keeps in-session switching fully working.

## 2026-11-23 - Known limitation: read-modify-write race (superseded by 2026-12-02)

The script reads `settings.json`, changes it and writes the whole file back.
If another process writes to the file in the same moment (Claude Code itself,
or another tool), its change can be lost. The window is a few milliseconds,
and the script writes only when something differs. Claude Code's own
save-as-default has the same race
([#93742](https://github.com/anthropics/claude-code/issues/93742)). Not worth
file locking.
