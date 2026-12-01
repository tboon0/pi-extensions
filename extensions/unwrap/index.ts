import { spawnSync } from "node:child_process";
import type { ExtensionAPI, ExtensionCommandContext } from "@earendil-works/pi-coding-agent";
import { matchSelection } from "./match.mjs";

function* sources(ctx: ExtensionCommandContext) {
  for (const entry of ctx.sessionManager.getBranch()) {
    if (entry.type !== "message") continue;
    const msg = entry.message;
    if (msg.role !== "assistant") continue;
    for (const block of msg.content) if (block.type === "text") yield block.text;
  }
}

function pasteboard(command: "pbcopy" | "pbpaste", input?: string) {
  const result = spawnSync(`/usr/bin/${command}`, command === "pbpaste" ? ["-Prefer", "txt"] : [], {
    input, timeout: 1500, maxBuffer: 256 * 1024, env: { ...process.env, LC_ALL: "en_US.UTF-8" },
    stdio: ["pipe", "pipe", "ignore"],
  });
  if (result.error || result.status !== 0) throw new Error("Pasteboard unavailable");
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(result.stdout);
}

export function unwrap(ctx: ExtensionCommandContext, io = pasteboard, trimEdges = false) {
  try {
    const selection = io("pbpaste");
    const query = trimEdges && selection.length <= 65536 ? selection.trim() : selection;
    const text = matchSelection(query, sources(ctx));
    if (text === undefined) return trimEdges ? "No unique source match. Clipboard unchanged."
      : "No unique source match. Clipboard unchanged. For copied edge padding, try /unwrap trim.";
    if (text === selection) return "Selection already matches the source.";
    if (io("pbpaste") !== selection) return "Clipboard changed. Copy the selection again.";
    io("pbcopy", text);
    return "Copied the selected source text.";
  } catch {
    return "Could not process the clipboard.";
  }
}

export default function (pi: ExtensionAPI) {
  pi.registerCommand("unwrap", {
    description: "Restore original line breaks in a copied assistant reply (macOS)",
    handler: async (args, ctx) => {
      if (ctx.mode !== "tui") return;
      const option = args.trim();
      ctx.ui.notify(process.platform !== "darwin" ? "/unwrap requires macOS."
        : option && option !== "trim" ? "Usage: /unwrap [trim]" : unwrap(ctx, pasteboard, option === "trim"), "info");
    },
  });
}
