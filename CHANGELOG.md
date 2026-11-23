# Changelog

Semantic versioning.

## 0.2.0 - 2026-11-23

- Permission mode: Claude Code via the VS Code setting
  `claudeCode.initialPermissionMode`, Codex "Approve for me" via
  `approvals_reviewer = "auto_review"` in `config.toml`.
- Documented that Codex saves permission-mode picks across chats, with no
  per-chat override.

## 0.1.0 - 2026-11-23

- First release: Claude Code hook `reset-model-defaults.mjs` with its hook setup,
  Codex config and VS Code behavior notes, README and decision log.
