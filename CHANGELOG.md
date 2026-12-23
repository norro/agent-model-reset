# Changelog

Semantic versioning.

## [Unreleased]

## 0.3.1 - 2026-12-23

- Update the default effort entries to Claude Opus and Sonnet 5.6 / medium,
  and the Antigravity CLI default to Gemini Helium / medium.

## 0.3.0 - 2026-12-18

- Added Antigravity CLI (`agy`) support via `--agy` in
  `reset-model-defaults.mjs` (`Stop` + `SessionStart` in
  `~/.gemini/config/hooks.json`), restoring `model` and `agentMode` in
  `~/.gemini/antigravity-cli/settings.json`.
- README and decision log: documented `agy` session-only flags, `SessionStart`
  timing gap, `transcriptPath` guard, and why the Antigravity desktop app is
  not hook-resettable.

## 0.2.3 - 2026-12-14

- README: corrected 0.2.2. A typed `/model <name>` in the VS Code panel is
  not reset before the next new session; documented as a known gap with a
  workaround.

## 0.2.2 - 2026-12-14

- README: tested with Claude Code 2.1.346 (hook verified: a new session
  starts on the default model after a model switch). Documented that a typed
  `/model <name>` in the VS Code panel is now saved as default (2.1.345).
- Decision log: upstream status check for Claude Code 2.1.331-2.1.346.

## 0.2.1 - 2026-12-02

- README: clarified when the VS Code reset is needed; terminal `/model`
  effort report (#86873) now closed as fixed.
- Decision log: Claude Code's own `settings.json` save race (#93742) fixed
  in 2.1.323.

## 0.2.0 - 2026-11-23

- Permission mode: Claude Code via the VS Code setting
  `claudeCode.initialPermissionMode`, Codex "Approve for me" via
  `approvals_reviewer = "auto_review"` in `config.toml`.
- Documented that Codex saves permission-mode picks across chats, with no
  per-chat override.

## 0.1.0 - 2026-11-23

- First release: Claude Code hook `reset-model-defaults.mjs` with its hook setup,
  Codex config and VS Code behavior notes, README and decision log.
