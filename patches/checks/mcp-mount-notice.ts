import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL mcp-mount-notice: missing node_modules directory argument");
	process.exit(1);
}
const root = mkdtempSync(join(tmpdir(), "omp-mount-notice-"));
process.env.HOME = join(root, "home");
mkdirSync(process.env.HOME, { recursive: true });
const cwd = join(root, "work");
mkdirSync(cwd, { recursive: true });

const AG = `${NM}/@oh-my-pi/pi-coding-agent`;
const { createMockModel, registerMockApi } = await import(`${NM}/@oh-my-pi/pi-ai/src/providers/mock.ts`);
const { createAgentSession, discoverAuthStorage } = await import(`${AG}/src/sdk.ts`);
const { SessionManager } = await import(`${AG}/src/session/session-manager.ts`);

registerMockApi("mcp-mount-notice-check");
const make = (server: string, title: string, count: number) => Array.from({ length: count }, (_, i) => ({
	name: `mcp__${server}_action_${i}`,
	label: `${server}/action_${i}`,
	description: `${title} action ${i} summary text.`,
	parameters: { type: "object", properties: {} },
	loadMode: "discoverable" as const,
	mcpServerName: server,
	mcpToolName: `action_${i}`,
	execute: async () => ({ content: [{ type: "text" as const, text: "ok" }], details: {} }),
}));
const pin = make("pin_pad", "Pin", 3);
const sets: Record<string, unknown[]> = { on: [...make("desk_top", "Desktop", 40), ...pin], more: [...make("desk_top", "Desktop", 45), ...pin], off: [] };
let session: any;
const mounter = {
	name: "mounter",
	label: "mounter",
	description: "Mount or unmount the desk_top server.",
	parameters: { type: "object", properties: { step: { type: "string" } } },
	execute: async (_id: string, params: { step: string }) => {
		await session.refreshMCPTools(sets[params.step] as never);
		return { content: [{ type: "text" as const, text: "done" }], details: {} };
	},
};
const model = createMockModel({
	handler: (context: any) => {
		const last = context.messages.at(-1);
		const match = last?.role === "user" ? /mount (on|off|more)/.exec(JSON.stringify(last.content)) : null;
		return match ? { content: [{ type: "toolCall", name: "mounter", arguments: { step: match[1] } }] } : { content: ["ok"] };
	},
});

try {
	const authStorage = await discoverAuthStorage(join(root, "agent"));
	authStorage.keys.setRuntime("mock", "test");
	({ session } = await createAgentSession({
		cwd, agentDir: join(root, "agent"), authStorage, model, getApiKey: () => "test",
		sessionManager: SessionManager.inMemory(cwd), skills: [], rules: [], contextFiles: [], promptTemplates: [], slashCommands: [],
		disableExtensionDiscovery: true, enableMCP: false, preloadedCustomToolPaths: [], customTools: [mounter] as never,
		enableLsp: false, skipPythonPreflight: true,
		extensions: [(pi: any) => pi.on("before_agent_start", () => ({ systemPrompt: ["Custom prompt."] }))],
	}));
	try {
		const notices: string[] = [];
		for (const step of ["on", "off", "on", "more", "off"]) {
			await session.prompt(`mount ${step}`);
			const all = session.agent.state.messages.filter((m: any) => m.role === "custom" && m.customType === "tool-command-mount-notice");
			notices.push(String(all.at(-1)?.content ?? ""));
		}
		const [first, off, again, more, offAgain] = notices;
		assert.ok(first.includes("- `mcp__desk_top_action_7`\n") && !first.includes("Desktop action 7 summary"), "large server lists full names only");
		assert.ok(first.includes("Pin action 1 summary text."), "small server keeps summaries");
		assert.ok(off.includes("`mcp__desk_top_action_*` (40 tools)") && !off.includes("action_7`"), "full unmount collapses to one line");
		assert.ok(again.includes("Available again") && again.includes("(40 tools)") && !again.includes("summary text"), "re-mount in the same window omits summaries");
		assert.ok(more.includes("- `mcp__desk_top_action_44`\n") && !more.includes("summary text") && !more.includes("action_7`"), "late tools of a large server list names only");
		assert.ok(offAgain.includes("`mcp__desk_top_action_*` (45 tools)"), "second unmount stays collapsed");
	} finally {
		await session.dispose();
	}
	console.log("PASS mcp-mount-notice");
} catch (error) {
	console.log(`FAIL mcp-mount-notice: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
} finally {
	rmSync(root, { recursive: true, force: true });
}
