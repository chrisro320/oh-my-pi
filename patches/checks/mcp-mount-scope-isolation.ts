import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL mcp-mount-scope-isolation: missing node_modules directory argument");
	process.exit(1);
}
const root = mkdtempSync(join(tmpdir(), "omp-mcp-scope-"));
process.env.HOME = join(root, "home");
const agentDir = join(process.env.HOME, ".omp", "agent");
process.env.PI_CODING_AGENT_DIR = agentDir;
const cwd = join(root, "work");
mkdirSync(agentDir, { recursive: true });
mkdirSync(cwd, { recursive: true });

const serverScript = join(root, "fake-mcp.ts");
writeFileSync(
	serverScript,
	`let b="";process.stdin.setEncoding("utf8");process.stdin.on("data",c=>{b+=c;for(;;){const i=b.indexOf("\\n");if(i<0)break;const l=b.slice(0,i).trim();b=b.slice(i+1);if(!l)continue;const m=JSON.parse(l);if(m.method==="initialize")process.stdout.write(JSON.stringify({jsonrpc:"2.0",id:m.id,result:{protocolVersion:"2024-11-05",capabilities:{tools:{}},serverInfo:{name:"ephemeral",version:"1.0.0"},instructions:"EPHEMERAL_INSTRUCTIONS_MARKER"}})+"\\n");else if(m.method==="tools/list")process.stdout.write(JSON.stringify({jsonrpc:"2.0",id:m.id,result:{tools:[{name:"gui_click",description:"Click hidden desktop",inputSchema:{type:"object",properties:{}}}]}})+"\\n");}});`,
);
writeFileSync(
	join(agentDir, "mcp.json"),
	JSON.stringify({
		mcpServers: { ephemeral: { type: "stdio", command: process.execPath, args: [serverScript] } },
		disabledServers: ["ephemeral"],
	}),
);

const AG = `${NM}/@oh-my-pi/pi-coding-agent`;
const AI = `${NM}/@oh-my-pi/pi-ai`;
const { MCPManager } = await import(`${AG}/src/mcp/manager.ts`);
const { createMockModel, registerMockApi } = await import(`${AI}/src/providers/mock.ts`);
const { createAgentSession, discoverAuthStorage } = await import(`${AG}/src/sdk.ts`);
const { SessionManager } = await import(`${AG}/src/session/session-manager.ts`);

registerMockApi("mcp-mount-scope-isolation-check");
const model = createMockModel({ responses: [] });
const manager = new MCPManager(cwd);

try {
	await manager.discoverAndConnect({ enableProjectConfig: false });
	assert.equal(manager.getTools().length, 0, "disabled server must not connect at startup");
	await manager.mountServer("ephemeral", undefined);
	assert.ok(manager.getTools().some(t => t.name === "mcp__ephemeral_gui_click"), "owner must see mounted tool");
	assert.equal(manager.getServerInstructions().get("ephemeral"), "EPHEMERAL_INSTRUCTIONS_MARKER");
	manager.openToolScope("sub-a");
	assert.equal(manager.getTools("sub-a").length, 0, "subagent must not inherit owner ephemeral mount tools");
	assert.equal(manager.getServerInstructions("sub-a").size, 0, "subagent must not inherit owner ephemeral mount instructions");
	assert.equal(manager.listServers("sub-a").length, 0, "subagent listServers must hide unmounted ephemeral server");

	const authStorage = await discoverAuthStorage(agentDir);
	authStorage.keys.setRuntime("mock", "test");
	const { session } = await createAgentSession({
		cwd, agentDir, authStorage, model, getApiKey: () => "test", sessionManager: SessionManager.inMemory(cwd),
		skills: [], rules: [], contextFiles: [], promptTemplates: [], slashCommands: [],
		disableExtensionDiscovery: true, enableMCP: true, mcpManager: manager, mcpToolScope: "sub-a", mcpTools: [],
		preloadedCustomToolPaths: [], enableLsp: false, skipPythonPreflight: true,
	});
	try {
		const prompt = (Array.isArray(session.systemPrompt) ? session.systemPrompt : [String(session.systemPrompt ?? "")]).join("\n");
		assert.equal(prompt.includes("EPHEMERAL_INSTRUCTIONS_MARKER"), false, "subagent prompt must omit owner ephemeral instructions");
		assert.equal(prompt.includes("## MCP Tool Commands"), false, "subagent prompt must omit owner ephemeral tool commands");
	} finally {
		await session.dispose();
	}
	await manager.mountServer("ephemeral", undefined, { scope: "sub-a" });
	assert.ok(manager.getTools("sub-a").some(t => t.name === "mcp__ephemeral_gui_click") && manager.getServerInstructions("sub-a").get("ephemeral") === "EPHEMERAL_INSTRUCTIONS_MARKER", "explicit subagent mount must expose tool and instructions");
	manager.openToolScope("sub-b");
	assert.equal(manager.getTools("sub-b").length, 0, "sibling subagent must remain isolated");
	await manager.unmountServer("ephemeral", "sub-a");
	assert.ok(manager.getTools("sub-a").length === 0 && manager.getTools().some(t => t.name === "mcp__ephemeral_gui_click"), "subagent unmount must keep owner mount alive");
	await manager.unmountServer("ephemeral");
	assert.equal(manager.getTools().length, 0, "owner unmount must tear down server");
	await manager.mountServer("ephemeral", undefined, { scope: "sub-b" });
	assert.ok(manager.getTools("sub-b").some(t => t.name === "mcp__ephemeral_gui_click") && manager.getTools().length === 0, "subagent-only mount must stay isolated from owner");
	manager.closeToolScope("sub-b");
	assert.equal(manager.listServers("sub-b").length, 0, "closing last mounted scope must drop mount");
	console.log("PASS mcp-mount-scope-isolation");
} catch (error) {
	console.log(`FAIL mcp-mount-scope-isolation: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
} finally {
	await manager.disconnectAll().catch(() => {});
	rmSync(root, { recursive: true, force: true });
}
