# my-awesome-pi-list

One source of truth for my pi setup — which packages/extensions are installed (the tool list),
which skills are exposed, and the skill library behind them. Mirrored to my servers.

## what is in here

| path | what |
|---|---|
| `pi/settings.json` | packages, extensions, default tools — the tool list |
| `pi/mcp.json` | MCP servers |
| `pi/models.json` | provider/model list, **apiKey stripped** |
| `pi/AGENTS.md` | global instructions |
| `pi/extensions/` | local extensions, including `pi-list-sync.ts` (the hook) |
| `pi/skills.txt` | which skills `~/.pi/agent/skills` exposes (name only, they are symlinks) |
| `pi/skills/` | skills that live only under `~/.pi/agent/skills` |
| `library/skills/` | the real skill library, mirrored from `~/.agents/skills` |
| `hosts.example.txt` | template for `hosts.txt` |

Not tracked, on purpose: `hosts.txt` (your aliases), `.hook` (which machine runs the hook),
`auth.json`, `models-store.json`, `web-search.json`, `mcp-cache.json`, `trust.json`,
sessions, npm caches. `push` also refuses to commit if a credential-looking string appears
in the staged `pi/` config.

## use

```sh
cp hosts.example.txt hosts.txt   # once, then put your ssh aliases in it
./sync.sh save      # local -> repo
./sync.sh push      # save, commit, push, ship + apply on every host in hosts.txt
./sync.sh apply     # repo -> this machine
./sync.sh hook      # arm the session-end hook here (writes .hook)
./sync.sh auto      # optional backstop: full push every hour (launchd / cron)
./sync.sh bootstrap # fresh server: install node + pi, then apply
```

## automation: hook first, timer second

`./sync.sh hook` writes a `.hook` marker. From then on the `pi-list-sync` extension
(`~/.pi/agent/extensions/pi-list-sync.ts`) fires on `session_shutdown`, spawns
`sync.sh push-if-changed` detached, and exits immediately. That path does a local rsync,
and if the config is unchanged **and** origin already has the same commit, it stops before
shipping anything. So: edit your tools or skills, quit pi, servers are updated.

`./sync.sh auto` adds an hourly launchd job (macOS) / cron entry (Linux) as a backstop for
machines where pi never ran, or where a host was added later. It always does the full
`push`. Log: `~/.pi-sync.log`. Choose one or the other, or both — they are idempotent.

A new server:

```sh
tar czf - --exclude .git . | ssh server-name 'mkdir -p ~/.pi-list && tar xzf - -C ~/.pi-list'
ssh server-name 'cd ~/.pi-list && bash sync.sh bootstrap'
```

## notes

- `apply` is additive: it adds and updates skills, never deletes ones a host already has.
- hosts need no git or github access — the laptop ships the repo over ssh with tar
  (macOS openrsync cannot talk to GNU rsync 3.x, and some hosts have no rsync at all).
- `pi update --extensions` on a host installs every package in `pi/settings.json`.
- each host keeps its own credentials (`pi auth login` once per host) — never synced.
