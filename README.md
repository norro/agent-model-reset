# agent-model-reset - v0.2.0

Your coding agent's default model, effort and permission mode should stay the
default. A switch for one hard task should last one session or chat, not
silently become the new default.

- **Claude Code:** model and effort need a hook (below). `/model` and
  `/effort` otherwise persist every pick globally. The permission mode needs
  one VS Code setting.
- **Codex (VS Code):** needs only the right config. Model and effort picks are
  already per chat. Permission-mode picks are not, and no config fixes that
  (see below).

**Scope: VS Code only.** I built and tested this only with the Claude Code
and Codex extensions for VS Code (Claude Code 2.1.330, Codex `openai.chatgpt`
26.1117, Node 26, Windows 11). I have not tested the standalone clients: the
Claude Code terminal CLI and desktop app, or the Codex CLI and app. The Claude
Code CLI reads the same `settings.json` and hooks, so the hook should work
there too, but that is unverified.

## Claude Code

### Why

`/model`, `/effort` and the VS Code model picker save your pick to
`~/.claude/settings.json`. That makes it the default for every later session,
including other projects and parallel windows. The session-only options don't
fully help: `/model`'s `s` key keeps the model for this session only but still
writes effort globally ([#86873](https://github.com/anthropics/claude-code/issues/86873)).
Requests to make session scope the default were closed as not planned
([#78654](https://github.com/anthropics/claude-code/issues/78654),
[#63413](https://github.com/anthropics/claude-code/issues/63413)).

### Install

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

### How it behaves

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
saves any pick in the permissions dropdown, also one made mid-chat, and uses
it for every later chat ahead of `config.toml`. There is no per-chat override
and no setting to turn this off (tested with `openai.chatgpt` 26.1117).

- **To restore the default:** pick "Approve for me" once in an empty composer.
  Fresh chats then start in it again.
- **After a temporary switch** you have to do that by hand. The saved pick
  lives in the extension's VS Code state, which a script can't reliably edit
  while VS Code runs.

## Expected lifetime

The Claude Code hook is a workaround. It becomes unnecessary once Claude Code
offers a session-scoped `/model` and `/effort` that doesn't write to the user
settings, or a setting to turn that persistence off. As of 2026-11, related
requests are closed as not planned and [#86873](https://github.com/anthropics/claude-code/issues/86873)
is still open. Check those before installing. Removal is two steps: delete the
hook entries, then delete the script. The Claude Code permission setting and
the Codex part are plain configuration and stay valid as long as those keys
exist.

## More

- [DECISIONS.md](DECISIONS.md) - design decisions and rejected alternatives
- [CHANGELOG.md](CHANGELOG.md)
- License: [MIT](LICENSE)
