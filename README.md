# claude-model-reset - v0.1.0

Make Claude Code's `/model` and `/effort` picks last **one session**. Every new
session starts on your defaults again.

One dependency-free Node script plus three hook entries. Tested with Claude
Code 2.1.326 and Node 26 on Windows 11.

## Why

`/model`, `/effort` and the VS Code model picker save your pick to
`~/.claude/settings.json`. That makes it the default for every later session,
including other projects and parallel windows. If you switch to a bigger model
or higher effort for one hard task, it silently stays that way.

The session-only options don't fully help: `/model`'s `s` key keeps the model
for this session only but still writes effort globally
([#86873](https://github.com/anthropics/claude-code/issues/86873)). Requests
to make session scope the default were closed as not planned
([#78654](https://github.com/anthropics/claude-code/issues/78654),
[#63413](https://github.com/anthropics/claude-code/issues/63413)).

## Install

1. Copy [reset-model-defaults.mjs](reset-model-defaults.mjs) to
   `~/.claude/hooks/` and set your `DEFAULTS` at the top of the file.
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

## How it behaves

- **The current session keeps your pick.** It read its model at startup, and
  the reset only changes the file.
- **New sessions start on the defaults.** Parallel sessions are not affected.
- **`/clear` keeps the session's pick.** Hooks can't set the active model, so
  open a new session to get the defaults back. `--resume`/`--continue` also
  keeps the resumed session's model.
- **A new session may briefly show the old model** for about a second at
  start, then switches to the default.
- **Defaults live in the script.** Picks made with `/model` and `/effort` are
  reverted on purpose.
- **The reset replaces `modelSettings` as a whole.** Effort entries for models
  not in `DEFAULTS` are dropped.
- **Model IDs change.** Effort is stored per full model ID (e.g.
  `claude-opus-5-5`). When a new model ships, add its ID to `DEFAULTS`.
- **Formatting is not preserved.** When the script writes, `settings.json` is
  re-serialized with 2-space indentation. It writes only when something
  differs.

## Codex

Codex needs no equivalent hook. In the Codex VS Code extension, a model or
effort change made in a chat after its first message stays in that chat. Fresh
chats use `model` / `model_reasoning_effort` from `~/.codex/config.toml`.

## Expected lifetime

This is a workaround. It becomes unnecessary once Claude Code offers a
session-scoped `/model` and `/effort` that doesn't write to the user settings,
or a setting to turn that persistence off. As of 2026-11, related requests are
closed as not planned and [#86873](https://github.com/anthropics/claude-code/issues/86873)
is still open. Check those before installing. Removal is two steps: delete the
hook entries, then delete the script.

## More

- [DECISIONS.md](DECISIONS.md) - design decisions and rejected alternatives
- [CHANGELOG.md](CHANGELOG.md)
- License: [MIT](LICENSE)
