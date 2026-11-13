// 0074: extension-injected context must not clear the message cache
// breakpoints. A per-call context message at the tail of the request must leave
// the rolling anchor on the newest message (and keep the 4-breakpoint cap).
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL anthropic-cache: missing node_modules directory argument");
	process.exit(1);
}
// Isolate logs from the real HOME and capture plain JSON request bodies.
process.env.HOME = mkdtempSync(join(tmpdir(), "omp-anthropic-cache-"));
process.env.PI_REQUEST_COMPRESSION = "0";

const AI = `${NM}/@oh-my-pi/pi-ai`;
// Runtime-selected root: the check must exercise the tree it is handed.
const { streamAnthropic } = await import(`${AI}/src/providers/anthropic.ts`);
const { markPerCallContextMessage } = await import(`${AI}/src/utils/block-symbols.ts`);
const { getBundledModel } = await import(`${NM}/@oh-my-pi/pi-catalog/src/models.ts`);

interface Block {
	type?: string;
	text?: string;
	cache_control?: unknown;
}
interface WireMessage {
	role: string;
	content: string | Block[];
}
const wire: { messages: WireMessage[] }[] = [];
const sink = (async (input: string | URL | Request, init?: RequestInit) => {
	const request = new Request(input, init);
	wire.push(JSON.parse(await request.text()));
	return new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "OFFLINE" } }), {
		status: 400,
		headers: { "content-type": "application/json" },
	});
}) as typeof fetch;
const breakpoints = (payload: { messages: WireMessage[] }) =>
	payload.messages.flatMap((message, index) =>
		Array.isArray(message.content) && message.content.some(block => block.cache_control !== undefined)
			? [index]
			: [],
	);

try {
	const model = getBundledModel("anthropic", "claude-opus-5");
	if (!model) throw new Error("catalog has no claude-opus-5 fixture");
	const user = (text: string) => ({ role: "user", content: [{ type: "text", text }], timestamp: 1 });
	const assistant = {
		role: "assistant",
		content: [{ type: "text", text: "Inspecting." }],
		api: model.api,
		provider: model.provider,
		model: model.id,
		usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } },
		stopReason: "stop",
		timestamp: 2,
	};
	const injected = user("Inspect the bug.\n<session-context>stable extension context</session-context>");
	markPerCallContextMessage(injected as never);
	await streamAnthropic(
		model,
		{
			systemPrompt: ["Stable rules."],
			messages: [user("Stable first turn."), assistant, injected] as never,
			tools: [{ name: "inspect", description: "Inspect", parameters: { type: "object", properties: {} } }],
		},
		{ apiKey: "offline-api-key", fetch: sink, cacheRetention: "long", maxTokens: 16, maxRetries: 0 },
	).result();
	const payload = wire[0];
	if (!payload) throw new Error("no request reached the offline sink");
	const marked = breakpoints(payload);
	const tail = payload.messages.length - 1;
	if (!marked.includes(tail)) throw new Error(`tail message ${tail} carries no cache breakpoint (marked: ${marked.join(",")})`);
	if (marked.length > 4) throw new Error(`request carries ${marked.length} message breakpoints, Anthropic allows 4`);
	console.log("PASS anthropic-cache");
} catch (error) {
	console.log(`FAIL anthropic-cache: ${(error as Error).message}`);
	process.exit(1);
}
