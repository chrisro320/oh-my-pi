import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL eval-tool-names: missing node_modules directory argument");
	process.exit(1);
}
const root = mkdtempSync(join(tmpdir(), "omp-eval-tool-names-"));
process.env.HOME = join(root, "home");
mkdirSync(process.env.HOME, { recursive: true });
const cwd = join(root, "work");
mkdirSync(cwd, { recursive: true });

const AG = `${NM}/@oh-my-pi/pi-coding-agent`;
const AI = `${NM}/@oh-my-pi/pi-ai`;
const { createMockModel, registerMockApi } = await import(`${AI}/src/providers/mock.ts`);
const { createAgentSession, discoverAuthStorage } = await import(`${AG}/src/sdk.ts`);
const { SessionManager } = await import(`${AG}/src/session/session-manager.ts`);

registerMockApi("eval-tool-names-check");
const model = createMockModel({ responses: [] });

try {
	const authStorage = await discoverAuthStorage(join(root, "agent"));
	authStorage.keys.setRuntime("mock", "test");
	const { session } = await createAgentSession({
		cwd,
		agentDir: join(root, "agent"),
		authStorage,
		model,
		getApiKey: () => "test",
		systemPrompt: "Test only.",
		sessionManager: SessionManager.inMemory(cwd),
		skills: [],
		rules: [],
		contextFiles: [],
		promptTemplates: [],
		slashCommands: [],
		disableExtensionDiscovery: true,
		enableMCP: false,
		preloadedCustomToolPaths: [],
		enableLsp: false,
		skipPythonPreflight: true,
	});
	try {
		const mounted = session.getMountedToolCommandNames();
		assert.ok(mounted.includes("ast_edit"), `fixture must mount ast_edit as tool command (got: ${mounted.join(", ")})`);
		assert.ok(session.getEvalBridgeToolNames().includes("ast_edit"), "mounted tool must stay authorized in eval bridge");
		assert.ok(session.getToolForEvalBridge("ast_edit"), "mounted tool must stay callable via eval bridge");
		const advertised = session.getAdvertisedEvalToolNames();
		assert.ok(advertised.includes("read") && advertised.includes("bash"), "top-level tools must stay advertised");
		assert.equal(advertised.includes("ast_edit"), false, "mounted tool command must be omitted from advertised eval tool names");
		const evalTool = session.getToolByName("eval");
		assert.ok(evalTool && typeof evalTool.description === "string", "eval tool must be registered");
		const match = /^Session tool names: (.+)\.$/m.exec(evalTool.description);
		assert.ok(match, "eval description must include Session tool names line");
		const listed = match[1].split(", ");
		assert.ok(listed.includes("read") && listed.includes("bash"), "eval description must list top-level tools");
		assert.equal(listed.includes("ast_edit"), false, "eval description must omit mounted tool commands");
	} finally {
		await session.dispose();
	}
	console.log("PASS eval-tool-names");
} catch (error) {
	console.log(`FAIL eval-tool-names: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
} finally {
	rmSync(root, { recursive: true, force: true });
}
