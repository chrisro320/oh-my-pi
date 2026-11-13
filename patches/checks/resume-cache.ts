// 0076/0077/0084: a recovery reminder appended to a rebuilt context is
// persisted at its slot, so a resumed process replays the same provider-facing
// prefix; an unpersisted reminder would be re-appended at the tail instead.
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL resume-cache: missing node_modules directory argument");
	process.exit(1);
}
const root = mkdtempSync(join(tmpdir(), "omp-resume-cache-"));
process.env.HOME = join(root, "home");
mkdirSync(process.env.HOME, { recursive: true });
const cwd = join(root, "work");
mkdirSync(cwd, { recursive: true });

// Runtime-selected root: the check must exercise the tree it is handed.
const AG = `${NM}/@oh-my-pi/pi-coding-agent`;
const AI = `${NM}/@oh-my-pi/pi-ai`;
const { createMockModel, registerMockApi } = await import(`${AI}/src/providers/mock.ts`);
const { createAgentSession, discoverAuthStorage } = await import(`${AG}/src/sdk.ts`);
const { SessionManager } = await import(`${AG}/src/session/session-manager.ts`);
const { convertToLlm } = await import(`${AG}/src/session/messages.ts`);
const { updateEvalState } = await import(`${AG}/src/eval/state.ts`);

type Message = Record<string, unknown> & { role: string; customType?: string };
type Manager = InstanceType<typeof SessionManager>;
const wireOf = (messages: Message[]) =>
	convertToLlm(messages as never).map(message => {
		const { timestamp: _timestamp, ...rest } = message as Record<string, unknown>;
		return JSON.stringify(rest);
	});
const reminderCount = (manager: Manager) =>
	manager.getBranch().filter(entry => entry.type === "custom_message" && entry.customType === "eval-state-context").length;

registerMockApi("resume-cache-check");
const model = createMockModel({ responses: [] });
const assistant = (content: unknown[], timestamp: number) => ({ role: "assistant", content, api: model.api, provider: model.provider, model: model.id,
	usage: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } },
	stopReason: "stop", timestamp });
async function open(sessionManager: Manager) {
	const authStorage = await discoverAuthStorage(join(root, "agent"));
	authStorage.keys.setRuntime("mock", "test");
	const { session } = await createAgentSession({
		cwd, agentDir: join(root, "agent"), authStorage, model, getApiKey: () => "test",
		systemPrompt: "Test only.", sessionManager, skills: [], rules: [], contextFiles: [],
		promptTemplates: [], slashCommands: [], disableExtensionDiscovery: true, enableMCP: false,
		preloadedCustomToolPaths: [], enableLsp: false, skipPythonPreflight: true,
		toolNames: [], restrictToolNames: true,
	});
	return session;
}

try {
	const liveManager = SessionManager.inMemory(cwd);
	liveManager.appendMessage({ role: "user", content: [{ type: "text", text: "run eval" }], timestamp: 1 } as never);
	liveManager.appendMessage(assistant([{ type: "toolCall", id: "call-1", name: "eval", arguments: { code: "x = 1" } }], 2) as never);
	liveManager.appendMessage({ role: "toolResult", toolCallId: "call-1", toolName: "eval", content: [{ type: "text", text: "ok" }], isError: false, timestamp: 3 } as never);
	const live = await open(liveManager);
	updateEvalState({ cwd, getEvalSessionId: () => live.getEvalSessionId() } as never, { language: "python", kernelId: "probe-kernel", alive: true });
	// A rebuild after the runtime change appends a new reminder; it becomes the
	// live history, then one ordinary turn is persisted after it.
	const rebuilt = live.buildDisplaySessionContext(model);
	live.agent.replaceMessages(rebuilt.messages);
	for (const message of [
		{ role: "user", content: [{ type: "text", text: "next" }], timestamp: 4 },
		assistant([{ type: "text", text: "done" }], 5),
	]) {
		live.agent.appendMessage(message as never);
		liveManager.appendMessage(message as never);
	}
	const resumedManager = SessionManager.inMemory(cwd);
	for (const entry of liveManager.getEntries()) resumedManager.ingestReplicatedEntry(entry);
	if (reminderCount(resumedManager) < 2) throw new Error("the rebuilt eval reminder was not persisted");
	const resumed = await open(resumedManager);
	const resumedWire = JSON.stringify(wireOf(resumed.agent.state.messages as Message[]));
	const liveWire = JSON.stringify(wireOf(live.agent.state.messages as Message[]));
	if (resumedWire !== liveWire) throw new Error("the resumed provider prefix differs from the pre-resume prefix");
	await live.dispose();
	await resumed.dispose();
	console.log("PASS resume-cache");
} catch (error) {
	console.log(`FAIL resume-cache: ${(error as Error).message}`);
	process.exitCode = 1;
} finally {
	rmSync(root, { recursive: true, force: true });
}
