/** 0069: Codex resume restores the effort baseline and the branch's switch history from the transcript. */
import assert from "node:assert/strict";

const nm = process.argv[2];
if (!nm) {
	console.error("FAIL codex-effort: usage: bun codex-effort.ts <node_modules-dir>");
	process.exit(1);
}
// Runtime-selected tree under test; a static specifier cannot name it.
const { streamOpenAICodexResponses, buildTransformedCodexRequestBody } = await import(
	`${nm}/@oh-my-pi/pi-ai/src/providers/openai-codex-responses.ts`
);
const { getBundledModel } = await import(`${nm}/@oh-my-pi/pi-catalog/src/models.ts`);
type Turn = { role: string; content?: unknown; timestamp?: number };
type Wire = { input?: Array<{ type: string; reasoning?: { effort?: string } }>; reasoning?: { effort?: string } };
const bundled = getBundledModel("openai-codex", "gpt-6-astra");
assert.ok(bundled?.compat.supportsConfigurationUpdate, "fixture model needs configuration_update support");
const model = { ...bundled, baseUrl: "http://127.0.0.1:1/codex-effort-check" };
const user = (text: string): Turn => ({ role: "user", content: [{ type: "text", text }], timestamp: 1 });
const context = (messages: Turn[]) => ({ systemPrompt: ["Stable system"], messages });
const options = (effort: string, states: Map<string, unknown>) => ({
	apiKey: "local-fixture-not-a-credential",
	sessionId: "codex-effort-check",
	providerSessionState: states,
	preferWebsockets: false,
	reasoning: effort,
});
const updates = (body: Wire) =>
	(body.input ?? []).filter(item => item.type === "configuration_update").map(item => item.reasoning?.effort);

let wire: Wire = {};
let states = new Map<string, unknown>();
let sequence = 0;
globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
	wire = JSON.parse(String(init?.body));
	const id = `msg_${++sequence}`;
	const item = {
		type: "message",
		id,
		role: "assistant",
		status: "completed",
		content: [{ type: "output_text", text: "ok", annotations: [] }],
	};
	const events = [
		{ type: "response.output_item.added", output_index: 0, item: { ...item, content: [] } },
		{ type: "response.output_text.delta", item_id: id, output_index: 0, content_index: 0, delta: "ok" },
		{ type: "response.output_item.done", output_index: 0, item },
		{
			type: "response.completed",
			response: {
				id: `resp_${sequence}`,
				status: "completed",
				output: [item],
				usage: { input_tokens: 10, output_tokens: 1, input_tokens_details: { cached_tokens: 0 } },
			},
		},
	];
	return new Response(events.map(event => `data: ${JSON.stringify(event)}\n\n`).join(""), {
		headers: { "content-type": "text/event-stream" },
	});
}) as typeof fetch;

async function turn(messages: Turn[], effort: string) {
	const output = await streamOpenAICodexResponses(model, context(messages) as never, options(effort, states) as never).result();
	assert.equal(output.stopReason, "stop", `fixture stream failed: ${output.errorMessage ?? "unknown"}`);
	return output;
}

try {
	const first = [user("first")];
	const a = await turn(first, "low");
	assert.ok(a.providerPayload && "effortControl" in a.providerPayload, "response must persist its effort snapshot");
	const branch = [...first, a, user("second")];
	const b = await turn(branch, "xhigh");
	assert.equal(wire.reasoning?.effort, "low", "a switch must keep the original request baseline");
	assert.deepEqual(updates(wire), ["xhigh"], "a switch must ride as a configuration_update");
	const next = [...branch, b, user("third")];
	states = new Map();
	const resumed = await buildTransformedCodexRequestBody(
		model,
		context(structuredClone(next)) as never,
		options("xhigh", states) as never,
	);
	assert.equal(resumed.reasoning?.effort, "low", "resume must restore the first request's effort baseline");
	assert.deepEqual(updates(resumed), ["xhigh"], "resume must restore the switch history");
	console.log("PASS codex-effort");
} catch (error) {
	console.log(`FAIL codex-effort: ${error instanceof Error ? error.message : String(error)}`);
	process.exit(1);
}
