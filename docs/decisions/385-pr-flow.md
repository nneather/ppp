# 385 — Changes land by pull request

**Date:** 2026-12-30
**Module:** cross-module (repo infra)
**Tracker session:** ad-hoc

## Decided

- **Owner:** changes to ppp go through a pull request and merge once `check-and-test` passes. This replaces the "push straight to `main`" agent guidance in [105](105-solo-git-ship-agent-guidance.md) and [106](106-main-admin-bypass.md).
- **Why:** a direct push lands before the check has run. The check then reports on code that is already live.
- **Cost:** none. The repo is public, so GitHub-hosted Actions minutes are free. A run takes about two minutes.
- **Unchanged:** the GitHub settings. Admin bypass stays available for when Parker asks for a direct push. Reviews are still not required.

## Schema changes

- None.
