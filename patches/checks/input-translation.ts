/** 0082: ordinary input reaches the model translated while the transcript keeps the operator's original text. */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const nm = process.argv[2];
if (!nm) {
	console.error("FAIL input-translation: usage: bun input-translation.ts <node_modules-dir>");
	process.exit(1);
}
const root = mkdtempSync(join(tmpdir(), "omp-input-check-"));
process.env.HOME = root;
const original = "你好";
let failure: string | undefined;

try {
	// Runtime-selected tree under test; a static specifier cannot name it.
	const { createMockModel, registerMockApi } = await import(`${nm}/@oh-my-pi/pi-ai/src/providers/mock.ts`);
	const { createAgentSession, discoverAuthStorage } = await import(`${nm}/@oh-my-pi/pi-coding-agent/src/sdk.ts`);
	const { SessionManager } = await import(`${nm}/@oh-my-pi/pi-coding-agent/src/session/session-manager.ts`);
	const { initializeExtensions } = await import(`${nm}/@oh-my-pi/pi-coding-agent/src/modes/runtime-init.ts`);
	const { buildSessionContext } = await import(`${nm}/@oh-my-pi/pi-coding-agent/src/session/session-context.ts`);
	registerMockApi("input-translation-check");
	const cwd = join(root, "cwd");
	const agentDir = join(root, "agent");
	mkdirSync(cwd, { recursive: true });
	const authStorage = await discoverAuthStorage(agentDir);
	authStorage.keys.setRuntime("mock", "test");
	const model = createMockModel({ responses: [() => ({ content: ["ok"] })] });
	const manager = SessionManager.create(cwd, join(cwd, "sessions"));
	let seen: string | undefined, entryId: string | undefined;
	type Input = { text: string; sessionId: string; signal: AbortSignal };
	const translator = (pi: {
		on(event: string, handler: (event: Input) => unknown): void;
		appendEntryPersisted(type: string, data: unknown, options: Input): Promise<string>;
	}) => {
		pi.on("prepare_user_input", async event => {
			seen = event.text;
			entryId = await pi.appendEntryPersisted("omp-translator", { enabled: true }, event);
			return { action: "submit", modelText: event.text === original ? "hello" : event.text };
		});
	};
	const { session } = await createAgentSession({
		cwd, agentDir, authStorage, model, getApiKey: () => "test", sessionManager: manager,
		disableExtensionDiscovery: true, enableMCP: false, enableLsp: false, skipPythonPreflight: true,
		extensions: [translator],
	});
	await initializeExtensions(session, { reportSendError: assert.fail, reportRuntimeError: assert.fail });
	const runner = session.extensionRunner;
	assert.ok(runner, "session must expose an extension runner");
	const prepared = await runner.emitPrepareUserInput({
		type: "prepare_user_input", inputId: "input-translation-check", sessionId: manager.getSessionId(),
		target: "main", source: "interactive", submission: "submit", text: original,
		signal: new AbortController().signal,
	});
	assert.equal(seen, original, "the translator must receive the ordinary input");
	assert.equal(prepared.modelText, "hello", "the stub translator's English text must be used");
	await session.prompt(prepared.modelText, { displayText: original });

	const live = session.agent.state.messages.find(message => message.role === "user");
	assert.equal(live?.displayText, original, "the transcript must keep the original text");
	assert.ok(JSON.stringify(live?.content).includes("hello"), "the live message must carry the translated text");
	const wire = JSON.stringify(model.calls[0]?.context.messages);
	assert.ok(wire.includes("hello"), "the provider must receive the translated text");
	assert.ok(!wire.includes(original), "the original text must never reach the provider");
	assert.ok(!wire.includes("displayText"), "display-only text must be stripped from the wire");

	const file = manager.getSessionFile();
	assert.ok(file, "session must be file-backed");
	await manager.flush();
	const reopened = await SessionManager.open(file);
	const saved = reopened.getEntries().find(entry => entry.id === entryId);
	assert.ok(saved?.type === "custom" && saved.customType === "omp-translator" && saved.data.enabled === true);
	const rebuilt = buildSessionContext(reopened.getEntries(), reopened.getLeafId()).messages.find(
		message => message.role === "user",
	);
	assert.equal(rebuilt?.displayText, original, "resume must keep the original text");
	assert.ok(JSON.stringify(rebuilt?.content).includes("hello"), "resume must keep the translated text");
	console.log("PASS input-translation");
	await session.dispose();
} catch (error) {
	failure = (error instanceof Error ? error.message : String(error)).split("\n")[0];
}
rmSync(root, { recursive: true, force: true });
if (failure) {
	console.log(`FAIL input-translation: ${failure}`);
	process.exit(1);
}
