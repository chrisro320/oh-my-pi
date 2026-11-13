// 0035/0088: the compaction summary request rides the main chain's live cached
// prefix -- the whole live conversation, breakpoints included -- plus one
// appended instruction, instead of a transcript cut at the summary boundary.
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL compaction: missing node_modules directory argument");
	process.exit(1);
}
// Isolate logs from the real HOME and capture plain JSON request bodies.
process.env.HOME = mkdtempSync(join(tmpdir(), "omp-compaction-check-"));
process.env.PI_REQUEST_COMPRESSION = "0";

const CORE = `${NM}/@oh-my-pi/pi-agent-core`;
// Runtime-selected root: the check must exercise the tree it is handed.
const { generateSummary } = await import(`${CORE}/src/compaction/compaction.ts`);
const { getBundledModel } = await import(`${NM}/@oh-my-pi/pi-catalog/src/models.ts`);

interface Block { type: string; text?: string; cache_control?: unknown }
interface WireMessage { role: string; content: string | Block[] }
const textOf = (message: WireMessage): string =>
	typeof message.content === "string" ? message.content : message.content.map(block => block.text ?? "").join("");
const wire: { messages: WireMessage[] }[] = [];
const sink = (async (input: string | URL | Request, init?: RequestInit) => {
	const request = new Request(input, init);
	wire.push(JSON.parse(await request.text()));
	return new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "OFFLINE" } }), {
		status: 400,
		headers: { "content-type": "application/json" },
	});
}) as typeof fetch;
const liveMessages: { role: string; content: Block[]; timestamp: number }[] = [
	{ role: "user", content: [{ type: "text", text: "first turn", cache_control: { type: "ephemeral", ttl: "1h" } }], timestamp: 1 },
	{ role: "user", content: [{ type: "text", text: "second turn", cache_control: { type: "ephemeral", ttl: "1h" } }], timestamp: 2 },
];

try {
	const model = getBundledModel("anthropic", "claude-opus-5");
	if (!model) throw new Error("catalog has no claude-opus-5 fixture");
	let liveCalls = 0;
	const options = {
		fetch: sink,
		retainedTailMessages: [{ role: "user", content: [{ type: "text", text: "second turn" }], timestamp: 2 }],
		oneshotRetry: false,
		buildCachePreservingContext: async (scope: string) => {
			if (scope !== "live") return undefined;
			liveCalls++;
			return {
				context: {
					systemPrompt: ["Stable system."],
					messages: liveMessages,
					tools: [{ name: "inspect", description: "Inspect", parameters: { type: "object", properties: {} } }],
				},
				previousSummaryInPrefix: true,
			};
		},
	};
	// The offline sink answers 400; only the captured request matters.
	await generateSummary(
		[{ role: "user", content: [{ type: "text", text: "first turn" }], timestamp: 1 }] as never,
		model as never, 80_000, "offline-api-key", undefined, undefined, undefined, options as never,
	).catch(() => {});
	const payload = wire[0];
	if (!payload) throw new Error("no summarization request reached the offline sink");
	if (liveCalls !== 1) throw new Error("the summary request did not ask the host for its live chain");
	if (payload.messages.length !== liveMessages.length + 1) {
		throw new Error(`sent ${payload.messages.length} messages, expected the ${liveMessages.length}-message live chain plus one instruction`);
	}
	for (const [index, live] of liveMessages.entries()) {
		const sent = payload.messages[index];
		if (!sent || sent.role !== live.role || textOf(sent) !== live.content[0]?.text) {
			throw new Error(`message ${index} is not the live chain's message`);
		}
	}
	const prefixMarked = payload.messages.slice(0, -1).some(message =>
		Array.isArray(message.content) && message.content.some(block => block.cache_control !== undefined));
	if (!prefixMarked) throw new Error("the live prefix reached the provider without a cache breakpoint");
	if (!textOf(payload.messages.at(-1)!).includes("complete live session")) {
		throw new Error("the appended instruction does not state that the whole live conversation is summarized");
	}
	console.log("PASS compaction");
} catch (error) {
	console.log(`FAIL compaction: ${(error as Error).message}`);
	process.exit(1);
}
