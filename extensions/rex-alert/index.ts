import { basename } from "node:path";
import type { ExtensionAPI } from "@earendil-works/pi-coding-agent";

export default function rexAlert(pi: ExtensionAPI) {
	const block = process.env.REX_BLOCK;
	if (process.platform !== "darwin" || !block || process.env.PI_SUBAGENT_TOKEN) return;

	const group = `pi-${block}-${process.pid}`;
	// Serialize removal after delivery even when the user answers immediately.
	let pending = Promise.resolve();
	function notify(args: string[]) {
		pending = pending.then(async () => {
			await pi.exec("terminal-notifier", args, { timeout: 3000 });
		}).catch(() => {});
		return pending;
	}

	let active = false;
	pi.on("ui_prompt_start", (_event, ctx) => {
		if (active || ctx.mode !== "tui" || ctx.isIdle()) return;
		active = true;
		return notify(["-group", group, "-activate", "com.superlogical.rex",
			"-title", `Pi · ${basename(ctx.cwd)}`, "-message", "Input required in Rex"]);
	});
	function clear() {
		if (!active) return pending;
		active = false;
		return notify(["-remove", group]);
	}
	pi.on("ui_prompt_end", clear);
	pi.on("session_shutdown", clear);
}
