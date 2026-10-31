/**
 * opencode-session-id — mirror Pi's per-session id into a `session-id` header.
 *
 * Pi already labels OpenCode requests with x-opencode-session. The service also
 * reads `session-id` for cache routing, so copy one to the other per request.
 * Headers are rebuilt on every request, so /new, /fork, /resume and subagents
 * each get their own id with no session hooks.
 */
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function (pi: ExtensionAPI) {
	pi.on("before_provider_headers", (event) => {
		const source = Object.keys(event.headers).find((name) => name.toLowerCase() === "x-opencode-session");
		const id = source ? event.headers[source] : null;
		if (id) event.headers["session-id"] = id;
	});
}
