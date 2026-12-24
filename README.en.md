# dsh-test-progress

A "Task Progress" sidebar plugin for DSH (DeepSeek Harness): in any session and any multi-step task (pentest, coding, docs, research, ops, etc.), the agent calls the `test_progress` tool to stream the target, steps, current step, findings, and evidence into the session log; the sidebar tab opens automatically and refreshes on every call. The tool name stays `test_progress` for compatibility, but it is not limited to testing.

![Task Progress panel](preview.png)

## Features

- Task progress panel: target and objective, overall progress bar, highlighted current step, step list (status pills / spinner / notes), findings (colored by severity, with location, detail, and raw evidence), activity notes, sync state, elapsed time.
- Auto-open: when a run starts, the "Task Progress" tab opens in the right sidebar once per run (close it manually any time; reopen from the sidebar tab menu). It watches `sessions.list`, sidebar state, and the current session's `testProgress` projection face, rebinding when the session changes.
- Tab badge: `done/total` while active; `✓` for a finished run that was never opened.
- Task summary and "previous run" summary: shown after `finish`; the next `start` keeps the last finished run's summary.
- Copy progress button: builds a localized text snapshot and copies it (clipboard API with `textarea + execCommand` fallback).
- Update button: re-reads the session list and the task-progress projection (`sessions.refresh()` and `sessions.refreshProjections(sessionId)`) and refreshes the panel display; it never sends anything into the session. Available in any state; it shows "Updating…" while refreshing, "Updated" on success and "Update failed" on failure.
- zh / en UI copy registered through the Client locale service (`ctx.locale.register`); falls back to built-in Chinese when the locale service is absent.
- Accessibility: `role="progressbar"` with `aria-valuenow`, `aria-live="polite"` on the current-step area, `role="status"` on the state badge.
- Backward compatible: the legacy event type `test-progress/update` is still read by the projection.

## Requirements

- DSH `>=0.3.0-rc.1 <0.4.0`.
- `@deepseek-ai/dsh-session-store` (peer dependency): the host half writes ignorable plugin records via `appendPluginRecord`.
- The panel UI depends on the third-party plugin [`dsh-better-sidebar`](https://github.com/omdsh-dev/DSH-better-sidebar) (`betterSidebar` service). Without it, the `test_progress` tool still works, but the sidebar panel is not registered.

## Install

In the DSH plugin manager, **Plugins** > **Add plugin**:

1. Install the panel dependency `dsh-better-sidebar` first (optional; without it the `test_progress` tool still works, but the sidebar panel is not registered).
2. Install this plugin: enter the npm package name `dsh-test-progress`, or choose the local directory (this repository).

Changes to `index.js` require a DSH restart (or reloading the host plugin). Changes to `client.js` hot-reload while the DSH web dev build is running; otherwise refresh the page.

## Tool: `test_progress`

Every call writes an ignorable plugin record with `appendPluginRecord(session, 'plugin:dsh-test-progress/update', { progress })`, and the `testProgress` projection updates the UI.

| action | parameters | description |
| --- | --- | --- |
| `start` | `target` (required), `objective`, `steps` (string array) | Start a new run, reset progress; first step becomes `in_progress` |
| `step` | `id` (`s1`, `s2`…), `status` (`pending`/`in_progress`/`completed`/`blocked`/`skipped`), `title`, `note` | Update a step; omit `id` to target the current step; with `title` appends a new step |
| `finding` | `title` (required), `severity` (`critical`/`high`/`medium`/`low`/`info`), `detail`, `evidence`, `location` | Record a finding, auto-numbered `f1`, `f2`… |
| `note` | `text` (required) | Record an activity note |
| `finish` | `summary` | Finish the run; `in_progress` steps become `completed`, `pending` steps become `skipped` |
| `get` | none | Read the current progress plus a readable `snapshot` |

Any action other than `get` re-activates a finished run (clears summary and completion time) so work can continue. The tool description and `start` output embed usage guidance: any session with a multi-step task can use it; single-step Q&A does not need it.

### Limits

| Field | Limit |
| --- | --- |
| `target` | 200 chars |
| `objective` | 500 chars |
| Step / finding title | 200 chars |
| `note` | 1000 chars |
| `detail` | 2000 chars |
| `evidence` | 4000 chars |
| `location` | 300 chars |
| `summary` | 2000 chars |
| Steps | 50 (error when exceeded, reuse existing steps) |
| Findings | 100 (oldest is dropped with a notice) |
| Notes | last 50 kept |

Long text is truncated with a `…（已截断，原 N 字符）` marker. `start` stores the last finished run's summary in `previous`.

### Display name and compatibility identifiers

Display name is "任务进度" (Chinese) / "Task Progress" (English) in the sidebar tab, the plugin manager title (locale `meta.title`), and the tool call card (`presentCall`). The model-facing tool name remains `test_progress` (ASCII), and the event type `plugin:dsh-test-progress/update`, projection key `testProgress`, and tab type `test-progress:panel` stay unchanged.

## Files

| File | Purpose |
| --- | --- |
| `index.js` | Host plugin: registers the `test_progress` tool and `testProgress` session projection |
| `client.js` | Web plugin: registers the "Task Progress" sidebar tab and renders the projection live |
| `cordis.patch.yml` | Bundle patch inserting the `dsh-test-progress` plugin row |
| `package.json` | Bundle / client manifest (peerDependencies, locale and icon exports) |
| `locale/en.json`, `locale/zh.json` | Plugin display name and description (plugin manager reads `meta.title` / `description`) |
| `icon.svg` | Plugin icon |
| `CHANGELOG.md` | Version history |
| `test/` | Smoke tests without a DSH runtime (host stub + React stub for the client) |

## Development and tests

```bash
npm test
```

- `test/test.mjs`: uses an ESM loader to map `@deepseek-ai/dsh-session-store` to `test/stub-session-store.mjs`; covers start / step / new step / finding / note / finish / get / reopen / truncation / caps / previous summary / legacy event replay.
- `test/client-test.mjs`: loads `client.js` with minimal React and browser stubs and checks locale registration, tab registration and badge, panel render, accessibility attributes, and empty state.

## License

[MIT](LICENSE)
