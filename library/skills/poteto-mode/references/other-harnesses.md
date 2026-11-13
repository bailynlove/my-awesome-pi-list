# pstack in another harness

pstack skills are written for Cursor. In Pi, Claude Code, Codex, OpenCode, or any other harness, read this file once per session, then map each Cursor name below. If a field or value is not in your tool schema, drop it and say so in one line. Never pass a field your tool rejects.

## Tools

| Cursor | Pi | Other harnesses |
| --- | --- | --- |
| `Task` | `subagent` | the harness's subagent tool: `Agent` in Claude Code, `spawn_agent` in Codex, `task` in OpenCode |
| Parallel fan-out, several `Task` calls in one message | one call: `subagent({ workflow: "parallel", args: { tasks: [{ agent, task, model }] } })` | several calls in one message |
| `subagent_type: generalPurpose` | `agent: "delegate"`, or `worker` when the child edits files | `general-purpose` in Claude Code, `general` in OpenCode |
| `subagent_type: poteto-agent` | `agent: "worker"`, with `agents/poteto-agent.md` pasted into the brief | same as `generalPurpose`, plus that prompt |
| `subagent_type: "comment-sicko"` | `agent: "worker"`, with `references/comment-sicko.md` from the **no-comments** skill pasted verbatim | same, plus that prompt |
| `readonly: true` | `agent: "reviewer"` or `"scout"`, and say "do not edit files" in the brief | `Explore` in Claude Code; otherwise a read-only agent plus the sentence, then check `git status` |
| `readonly: false` | any agent that edits, `worker` by default | `general-purpose` |
| `run_in_background: true` | omit, launches are async by default | omit |
| `resume` | `subagent_send({ session, message })` to the same child, or `resume` on a workflow child | spawn a new child and paste the earlier result into its brief |
| `environment: "cloud"` | `worktree: true` | omit, unless the harness has worktree isolation |
| `environment: "local"` | omit | omit |
| `cloud_base_branch: <b>` | tell the child to check out `<b>` first | tell the child to check out `<b>` first |
| `file_attachments` | list the paths in the brief | list the paths in the brief |
| `AskQuestion` | none: ask in plain text, one question at a time | `AskUserQuestion` in Claude Code, `question` in OpenCode |

## Models

The role lines live in `~/.cursor/rules/pstack-models.mdc` in Cursor. Everywhere else they live in `~/.agents/pstack-models.md`, which lists slugs your harness can pass. Read that file, not the Cursor one. If the file or a role line is missing, use the skill's default. A value of `inherit-parent` or `auto` means pass no model and let the child inherit.

## Paths

| Cursor | Here |
| --- | --- |
| `.cursor/skills/`, `~/.cursor/skills/` | `.pi/skills/` and `~/.pi/agent/skills/` in Pi, `.claude/skills/` in Claude Code, `.agents/skills/` as the shared pool |
| `.cursor/rules/*.mdc` | not read. Use `AGENTS.md`, `CLAUDE.md`, or `~/.agents/pstack-models.md` |
| Transcripts in `~/.cursor/projects/<slug>/agent-transcripts/<uuid>/<uuid>.jsonl` | `~/.pi/agent/sessions/<slug>/<timestamp>_<uuid>.jsonl` in Pi, `~/.claude/projects/<slug>/<session>.jsonl` in Claude Code. The slug is the workspace path with `/` and `.` turned into `-`. The newest file in this workspace's folder is the current session |
| `/name` runs a skill | `read ~/.agents/skills/<name>/SKILL.md` and follow it, or type the skill's slash command if your harness lists it |

## Cursor-only features

Cursor Automations and their `api2.cursor.sh` webhooks, `SendToUser`, Bugbot, Cursor cloud agents and their dashboard, `/loop`, the built-in `create-skill` skill, and Plan Mode have no equivalent here. When a step needs one, write `Skipped: <step>. <reason>.` in one line and continue. Do not stop, ask, or retry. When a later step needs what you skipped, leave a placeholder and say so in that line.

`/loop` becomes: repeat at the stated cadence yourself, at the end of each turn, while the predicate is unmet. Say that you re-armed it. A shell timer or the harness's scheduler may stand in when it exists.