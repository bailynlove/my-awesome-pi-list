/**
 * pi-list-sync — after a session ends, ship the pi tool list + skill list.
 *
 * Spawns `sync.sh push-if-changed` detached, so it never slows pi's exit and
 * never blocks. That script exits immediately when nothing changed, so the
 * cost of a no-op session is one local rsync and one `git ls-remote`.
 *
 * Only armed on the machine that ran `sync.sh hook` (the .hook marker).
 * Every other machine receives this file but stays silent.
 */

import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
	const root = process.env.PI_LIST_ROOT ?? join(homedir(), "my-awesome-pi-list");
	const script = join(root, "sync.sh");
	const log = join(homedir(), ".pi-sync.log");

	pi.on("session_shutdown", () => {
		if (!existsSync(join(root, ".hook"))) return;
		if (!existsSync(script)) return;
		try {
			// $0 = script, $1 = log; detached so pi exits whenever it wants
			spawn("bash", ["-c", 'exec bash "$0" push-if-changed >>"$1" 2>&1', script, log], {
				detached: true,
				stdio: "ignore",
			}).unref();
		} catch {
			// never let a sync failure touch the session
		}
	});
}
