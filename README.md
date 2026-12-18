# agent-model-reset - v0.3.0

Your coding agent's default model, effort and permission mode should stay the
default. A switch for one hard task should last one session or chat, not
silently become the new default.

- **Claude Code (VS Code):** the hook restores your defaults after model or
  effort changes in the graphical chat panel. One VS Code setting controls
  the starting permission mode.
- **Codex (VS Code):** needs only the right config. Model and effort picks are
  already per chat. Permission-mode picks are not, and no config fixes that
  (see below).
- **Antigravity CLI (`agy`):** `--agy` runs the same script as an Antigravity
  hook to restore `model` and `agentMode` in `~/.gemini/antigravity-cli/settings.json`.
  The Antigravity desktop app keeps model picks in internal app state (not
  hook-resettable).

**Scope:** Claude Code and Codex were tested as VS Code extensions (Claude Code
2.1.346, Codex `openai.chatgpt` 26.1117, Node 26, Windows 11). Antigravity CLI
was tested with `agy` 1.6.0 on Linux. Other standalone clients (Claude Code
CLI/desktop, Codex CLI/app, Antigravity IDE extensions) are untested.

## Claude Code

### Why

The graphical VS Code model picker saves model changes to
`~/.claude/settings.json`. Anthropic's VS Code guide also says the Effort row
saves the selected level as that model's default, with `max` applying only
to the current session. Those saved defaults carry over to new chats,
including in other projects.
[Claude Code in VS Code](https://code.claude.com/docs/en/vs-code#use-the-prompt-box)

In the terminal, Anthropic documents `s` in the `/model` picker and `/effort`
slider for session-only changes.
[Model configuration](https://code.claude.com/docs/en/model-config#adjust-effort-level)

The older report about `/model` saving effort despite `s` was closed as
fixed in 2026-11. None of this changes the graphical VS Code picker.
Requests for session scope by default or a flag for the typed command were
closed as not planned.
[#86873](https://github.com/anthropics/claude-code/issues/86873),
[#78654](https://github.com/anthropics/claude-code/issues/78654),
[#63413](https://github.com/anthropics/claude-code/issues/63413)

### Install

1. Copy [reset-model-defaults.mjs](reset-model-defaults.mjs) to
   `~/.claude/hooks/` and set your `CLAUDE_DEFAULTS` at the top of the file.
2. Merge this into `~/.claude/settings.json`, using the script's absolute
   path (forward slashes also work on Windows):

   ```json
   "hooks": {
     "ConfigChange": [
       { "hooks": [{ "type": "command", "command": "node \"/home/you/.claude/hooks/reset-model-defaults.mjs\"", "timeout": 10 }] }
     ],
     "SessionEnd": [
       { "hooks": [{ "type": "command", "command": "node \"/home/you/.claude/hooks/reset-model-defaults.mjs\"", "timeout": 10 }] }
     ],
     "SessionStart": [
       { "matcher": "startup", "hooks": [{ "type": "command", "command": "node \"/home/you/.claude/hooks/reset-model-defaults.mjs\"", "timeout": 10 }] }
     ]
   }
   ```
3. Check: run `/model`, pick something else, then look at `~/.claude/settings.json`.
   `model` and `modelSettings` should be back on your defaults.

### How it behaves

- **The current session keeps your pick.** It read its model at startup, and
  the reset only changes the file.
- **New sessions start on the defaults.** Parallel sessions are not affected.
- **`/clear` keeps the session's pick.** Hooks can't set the active model, so
  open a new session to get the defaults back. `--resume`/`--continue` also
  keeps the resumed session's model.
- **A new session may briefly show the old model** for about a second at
  start, then switches to the default.
- **Known gap: a typed `/model <name>` in the panel.** Since Claude Code
  2.1.345 it is saved as the default ("saved as your default for new
  sessions"), but in testing with 2.1.346 no ConfigChange reset followed:
  `settings.json` kept the pick, and the next new session started on it.
  The file was back on the default afterwards. Workaround: type your
  default model again before opening a new session. The model button was
  last verified with 2.1.330.
- **Defaults live in the script.** Picks made with `/model` and `/effort` are
  reverted on purpose.
- **The reset replaces `modelSettings` as a whole.** Effort entries for models
  not in `CLAUDE_DEFAULTS` are dropped.
- **Model IDs change.** Effort is stored per full model ID (e.g.
  `claude-opus-5-5`). When a new model ships, add its ID to `CLAUDE_DEFAULTS`.
- **Formatting is not preserved.** When the script writes, `settings.json` is
  re-serialized with 2-space indentation. It writes only when something
  differs.

### Permission mode

The VS Code extension remembers the last permission mode you picked (Auto or
Accept edits) and starts new conversations in it. To always start in one
mode, set it in your VS Code user settings. The setting wins over the
remembered pick:

```json
"claudeCode.initialPermissionMode": "auto"
```

No hook is needed. A pick inside a conversation still applies to that
conversation, and the next new conversation starts in the setting's mode
again (tested: switched to Manual, a new conversation started in Auto). The
setting's enum lists no `auto`, so VS Code may flag the value; the extension
accepts it. The CLI reads `permissions.defaultMode` in
`~/.claude/settings.json` instead.

## Codex (VS Code extension)

### Model and effort

1. Set these keys at the top level of `~/.codex/config.toml` (or
   `$CODEX_HOME/config.toml`). The last three select the "Approve for me"
   permission mode, where a reviewer agent approves safe requests and asks
   you only about risky ones:

   ```toml
   model = "gpt-6.2-sol"
   model_reasoning_effort = "medium"
   sandbox_mode = "workspace-write"
   approval_policy = "on-request"
   approvals_reviewer = "auto_review"
   ```
2. **A running extension may keep its old settings** after you edit the
   file. If so, select the model and effort once in an empty composer (a new
   chat with no messages yet). Fresh chats then use the defaults.
3. **Temporary override:** change the model or effort in a chat after its
   first message. The change stays in that chat, and fresh chats still open on
   the config defaults.

No hook is needed. After an in-chat switch, a fresh chat still opened on the
config defaults.

### Permission mode

The last three keys above make "Approve for me" the config default
(`guardian_subagent` is an older alias of `auto_review`). But the extension
saves dropdown picks per host, including changes made mid-chat, and can use
them ahead of `config.toml` for new chats. The dropdown has no session-only
option. This was tested with `openai.chatgpt` 26.1117. The installed 26.1120
extension still writes the host preference when you pick a mode.

- **To restore the default:** pick "Approve for me" once in an empty composer.
  Fresh chats then start in it again.
- **After a temporary switch** you have to do that by hand. The saved pick
  lives in the extension's VS Code state, which a script can't reliably edit
  while VS Code runs.

## Antigravity CLI (`agy`)

### Why

In `agy` (tested on 1.6.0), interactive `/model` and `/effort` commands in the
TUI write `"model": "<Display Name (Effort)>"` (for example
`"Gemini 4 Hydrogen (High)"`) into `~/.gemini/antigravity-cli/settings.json`,
carrying the change over to new sessions.

For planned one-off runs from the shell, no hook is needed: `agy` supports
session-only flags `--model`, `--effort`, `--mode`, and `--settings`
("Settings for this session only, never saved").

### Install

1. Copy [reset-model-defaults.mjs](reset-model-defaults.mjs) to
   `~/.gemini/config/hooks/` and set `AGY_DEFAULTS` at the top of the file.
2. Merge this into `~/.gemini/config/hooks.json`, using the script's absolute
   path:

   ```json
   {
     "reset-agy-defaults": {
       "Stop": [
         {
           "type": "command",
           "command": "node \"/home/you/.gemini/config/hooks/reset-model-defaults.mjs\" --agy",
           "timeout": 10
         }
       ],
       "SessionStart": [
         {
           "type": "command",
           "command": "node \"/home/you/.gemini/config/hooks/reset-model-defaults.mjs\" --agy",
           "timeout": 10
         }
       ]
     }
   }
   ```

### How it behaves

- **No `ConfigChange` or `SessionEnd` hook in Antigravity.** `Stop` resets
  `~/.gemini/antigravity-cli/settings.json` at the end of every turn, and
  `SessionStart` acts as a fallback.
- **Known timing gap if you quit right after `/model`:** `SessionStart` fires
  after `agy` has already read `settings.json` for the new session. If you
  change `/model` in the TUI and `/quit` immediately without running a turn, the
  next session still starts on that pick while `SessionStart` resets the file
  for the session after it.
- **Only touches the CLI.** Global `~/.gemini/config/hooks.json` also fires
  for the Antigravity desktop app. The script inspects `transcriptPath` from
  stdin and skips resetting if the event did not come from `antigravity-cli`.
- **Antigravity desktop app:** stores model and thinking selection in internal
  app state (`antigravity_state.pbtxt`), not in an open JSON config, so a
  hook cannot reliably reset it (same limitation as Codex's permission mode).

## Expected lifetime

The Claude Code hook becomes unnecessary once the graphical Claude Code panel in
VS Code can change both model and effort for one chat without updating the
defaults, or offers a setting to turn off persistence. To remove it, delete its
entries from `~/.claude/settings.json`, then delete the script.

The Antigravity hook becomes unnecessary once interactive `/model` and `/effort`
commands in the `agy` TUI support session-only scope (like `--model`,
`--effort`, and `--mode` on the command line). To uninstall it, remove the
`reset-agy-defaults` entry from `~/.gemini/config/hooks.json` before removing
the copied script.

## More

- [DECISIONS.md](DECISIONS.md) - design decisions and rejected alternatives
- [CHANGELOG.md](CHANGELOG.md)
- License: [MIT](LICENSE)
