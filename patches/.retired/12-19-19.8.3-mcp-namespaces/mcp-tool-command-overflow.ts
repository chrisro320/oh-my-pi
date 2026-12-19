import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL mcp-tool-command-overflow: missing node_modules directory argument");
	process.exit(1);
}
const root = mkdtempSync(join(tmpdir(), "omp-mcp-overflow-"));
process.env.HOME = join(root, "home");
mkdirSync(process.env.HOME, { recursive: true });
const cwd = join(root, "work");
mkdirSync(cwd, { recursive: true });

const AG = `${NM}/@oh-my-pi/pi-coding-agent`;
const AI = `${NM}/@oh-my-pi/pi-ai`;
const { createMockModel, registerMockApi } = await import(`${AI}/src/providers/mock.ts`);
const { createAgentSession, discoverAuthStorage } = await import(`${AG}/src/sdk.ts`);
const { SessionManager } = await import(`${AG}/src/session/session-manager.ts`);

registerMockApi("mcp-tool-command-overflow-check");
const model = createMockModel({ responses: [] });
const emptySchema = { type: "object", properties: {} };
const customTools = Array.from({ length: 72 }, (_, idx) => {
	const suffix = String(idx).padStart(2, "0");
	const mcpToolName = `workspace_overflow_action_${suffix}`;
	return {
		name: `mcp__bigserver_${mcpToolName}`,
		label: `bigserver/${mcpToolName}`,
		description: `Execute synthetic overflow workspace action ${suffix}.`,
		parameters: emptySchema,
		loadMode: "discoverable" as const,
		mcpServerName: "bigserver",
		mcpToolName,
		execute: async () => ({ content: [{ type: "text" as const, text: "ok" }], details: {} }),
	};
});

try {
	const authStorage = await discoverAuthStorage(join(root, "agent"));
	authStorage.keys.setRuntime("mock", "test");
	const { session } = await createAgentSession({
		cwd,
		agentDir: join(root, "agent"),
		authStorage,
		model,
		getApiKey: () => "test",
		sessionManager: SessionManager.inMemory(cwd),
		skills: [],
		rules: [],
		contextFiles: [],
		promptTemplates: [],
		slashCommands: [],
		disableExtensionDiscovery: true,
		enableMCP: false,
		preloadedCustomToolPaths: [],
		customTools: customTools as never,
		enableLsp: false,
		skipPythonPreflight: true,
	});
	try {
		const mounted = session.getMountedToolCommandNames();
		assert.ok(mounted.includes("mcp__bigserver_workspace_overflow_action_71"), "overflow MCP tool must remain mounted for dispatch");
		const blocks = Array.isArray(session.systemPrompt) ? session.systemPrompt : [String(session.systemPrompt ?? "")];
		const mcpBlock = blocks.find(b => b.includes("## MCP Tool Commands"));
		assert.ok(mcpBlock, "system prompt must include MCP Tool Commands block");
		assert.ok(mcpBlock.includes("Additional mounted MCP tools omitted: prompt bounded."), "fixture must trigger MCP prompt bound");
		const cmdBlock = blocks.find(b => b.includes("## More commands (help on demand)"));
		assert.ok(cmdBlock, "system prompt must include More commands catalog block");
		assert.ok(cmdBlock.includes("`ast_edit`"), "non-MCP tool commands must remain in More commands catalog");
		assert.equal(cmdBlock.includes("mcp__bigserver_"), false, "omitted MCP tools must not overflow into More commands catalog");
	} finally {
		await session.dispose();
	}
	console.log("PASS mcp-tool-command-overflow");
} catch (error) {
	console.log(`FAIL mcp-tool-command-overflow: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
} finally {
	rmSync(root, { recursive: true, force: true });
}
