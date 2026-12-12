// @omp-managed-extension
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";

export const REQUIRED_ROLLOVER_TOOLS: readonly string[] = ["context_notes", "new_context", "read", "grep"];

const WRITE_ACK_TYPE = "context-notes-save-gate-ack";
function record(value: unknown): value is Record<string, unknown> {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

export default function contextNotesSaveGate(pi: ExtensionAPI): void {
	let pendingWrite: string | undefined;

	const notebookActive = (ctx: ExtensionContext): boolean => {
		if (ctx.agent.kind !== "main") return false;
		try {
			const tools = pi.getActiveTools();
			return Array.isArray(tools) && REQUIRED_ROLLOVER_TOOLS.every(name => tools.includes(name));
		} catch {
			// Runtime not initialized, or an unusable host: the notebook is not live.
			return false;
		}
	};

	pi.on("tool_call", (event, ctx) => {
		if (event.toolName !== "context_notes" || !notebookActive(ctx)) return;
		const { text, mode } = event.input;
		if (text === undefined && mode === undefined) return;
		if (pendingWrite) return { block: true, reason: "Save one notebook revision per tool batch; retry after its result." };
		if (mode !== "reset" && text !== "" && (typeof text !== "string" || !/^```context-notes-index[ \t]*\r?$/m.test(text))) {
			return { block: true, reason: "Use one fenced context-notes-index JSON block: version:1 and changed constraints/topics/decisions by ID." };
		}
		pendingWrite = event.toolCallId;
	});
	pi.on("tool_result", async (event, ctx) => {
		if (event.toolName !== "context_notes" || !notebookActive(ctx) || pendingWrite !== event.toolCallId) return;
		try {
			if (!event.isError) {
				const details = event.details;
				if (!record(details) || typeof details.entryId !== "string" || typeof details.text !== "string" ||
					details.bytes !== Buffer.byteLength(details.text)) throw new Error("Missing saved notebook revision.");
				const { entryId } = details;
				const entry = ctx.sessionManager.getEntry(entryId);
				if (entry?.type !== "custom" || entry.customType !== "experimental_context_notes" || !record(entry.data) ||
					entry.data.version !== 1 || entry.data.text !== details.text || !ctx.sessionManager.getBranch().some(item => item.id === entryId)) {
					throw new Error("Saved notebook revision is not on the current branch.");
				}
				if (ctx.sessionManager.getSessionFile()) {
					await pi.appendEntryPersisted(WRITE_ACK_TYPE, { version: 1, entryId }, {
						sessionId: ctx.sessionManager.getSessionId(), signal: new AbortController().signal,
					});
				} else {
					// In-memory SDK journals deliberately have no durable storage.
					pi.appendEntry(WRITE_ACK_TYPE, { version: 1, entryId });
				}
			}
		} catch (error) {
			return {
				isError: true,
				content: [{ type: "text", text: `Notebook write was not acknowledged: ${String(error)}. Read notes and retry.` }],
			};
		} finally {
			if (pendingWrite === event.toolCallId) pendingWrite = undefined;
		}
	});

	const clearPendingWrite = () => {
		pendingWrite = undefined;
	};
	pi.on("session_start", clearPendingWrite);
	pi.on("session_switch", clearPendingWrite);
	pi.on("session_branch", clearPendingWrite);
	pi.on("session_tree", clearPendingWrite);
	pi.on("turn_end", clearPendingWrite);
	pi.on("before_agent_start", clearPendingWrite);
}
