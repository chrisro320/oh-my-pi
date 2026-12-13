import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL anthropic-tool-wire-name: missing node_modules directory argument");
	process.exit(1);
}
process.env.HOME = mkdtempSync(join(tmpdir(), "omp-anthropic-wire-name-"));
process.env.PI_REQUEST_COMPRESSION = "0";
process.env.PI_ANTHROPIC_MESSAGE_THREADS = "0";

const AI = `${NM}/@oh-my-pi/pi-ai`;
const { streamAnthropic } = await import(`${AI}/src/providers/anthropic.ts`);
const { getBundledModel } = await import(`${NM}/@oh-my-pi/pi-catalog/src/models.ts`);

const sse = (events: Array<[string, unknown]>) =>
	events.map(([event, data]) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`).join("");

const unprefixed = "mcp__agent_workspace_linux_workspace_open_profile";
const firstStream = sse([
	["message_start", { type: "message_start", message: { id: "msg_1", type: "message", role: "assistant", model: "claude-opus-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 10, output_tokens: 1 } } }],
	["content_block_start", { type: "content_block_start", index: 0, content_block: { type: "tool_use", id: "toolu_01unprefixed", name: unprefixed, input: {} } }],
	["content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "input_json_delta", partial_json: "{\"id\":\"demo\"}" } }],
	["content_block_stop", { type: "content_block_stop", index: 0 }],
	["content_block_start", { type: "content_block_start", index: 1, content_block: { type: "tool_use", id: "toolu_02prefixed", name: "_bash", input: {} } }],
	["content_block_delta", { type: "content_block_delta", index: 1, delta: { type: "input_json_delta", partial_json: "{\"command\":\"true\"}" } }],
	["content_block_stop", { type: "content_block_stop", index: 1 }],
	["message_delta", { type: "message_delta", delta: { stop_reason: "tool_use", stop_sequence: null }, usage: { output_tokens: 12 } }],
	["message_stop", { type: "message_stop" }],
]);

const captured: Array<{ body: { messages: Array<{ role: string; content: Array<{ type?: string; name?: string }> }> }; headers: Headers }> = [];
let call = 0;
const fakeFetch = (async (input: string | URL | Request, init?: RequestInit) => {
	const req = new Request(input, init);
	captured.push({ body: JSON.parse(await req.text()), headers: req.headers });
	if (call++ === 0) {
		return new Response(firstStream, { status: 200, headers: { "content-type": "text/event-stream" } });
	}
	return new Response(JSON.stringify({ type: "error", error: { type: "invalid_request_error", message: "OFFLINE" } }), { status: 400, headers: { "content-type": "application/json" } });
}) as typeof fetch;

try {
	const model = getBundledModel("anthropic", "claude-opus-5-5");
	if (!model) throw new Error("catalog has no claude-opus-5-5 fixture");
	const tools = [{ name: "bash", description: "Run shell", parameters: { type: "object", properties: { command: { type: "string" } } } }];
	const userMsg = { role: "user", content: [{ type: "text", text: "open workspace" }], timestamp: 1 };
	const opts = { apiKey: "sk-ant-oat01-offline-test-token", fetch: fakeFetch, maxTokens: 64, maxRetries: 0 };
	const first = await streamAnthropic(model, { systemPrompt: ["Rules."], messages: [userMsg] as never, tools }, opts).result();
	const calls = first.content.filter((b: { type: string }) => b.type === "toolCall") as Array<{ id: string; name: string; wireName?: string }>;
	if (calls.length !== 2) throw new Error(`expected 2 toolCalls, got ${calls.length}`);
	if (calls[0].name !== unprefixed || calls[0].wireName !== unprefixed) {
		throw new Error(`unprefixed call lost wireName: ${JSON.stringify(calls[0])}`);
	}
	if (calls[1].name !== "bash" || calls[1].wireName !== undefined) {
		throw new Error(`prefixed call should omit wireName: ${JSON.stringify(calls[1])}`);
	}
	const results = [
		{ role: "toolResult", toolCallId: calls[0].id, toolName: unprefixed, content: [{ type: "text", text: "ok" }], isError: false, timestamp: 2 },
		{ role: "toolResult", toolCallId: calls[1].id, toolName: "bash", content: [{ type: "text", text: "ok" }], isError: false, timestamp: 3 },
	];
	await streamAnthropic(model, { systemPrompt: ["Rules."], messages: [userMsg, first, ...results] as never, tools }, opts).result();
	const second = captured[1];
	if (!second) throw new Error("second request did not reach fakeFetch");
	const replayed = second.body.messages.find(m => m.role === "assistant")?.content.filter(b => b.type === "tool_use").map(b => b.name) ?? [];
	if (replayed[0] !== unprefixed || replayed[1] !== "_bash") {
		throw new Error(`replayed tool_use names mismatch: ${JSON.stringify(replayed)}`);
	}
	const toolsUsed = second.headers.get("x-claude-code-sandy-plover") ?? "";
	if (!toolsUsed.includes(`"${unprefixed}"`) || toolsUsed.includes(`"_${unprefixed}"`)) {
		throw new Error(`tools-used header prefixed unprefixed call: ${toolsUsed}`);
	}
	console.log("PASS anthropic-tool-wire-name");
} catch (error) {
	console.log(`FAIL anthropic-tool-wire-name: ${(error as Error).message}`);
	process.exit(1);
}
