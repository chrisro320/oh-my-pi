import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = mkdtempSync(join(tmpdir(), "omp-noise-"));
const src = `${process.argv[2]}/@oh-my-pi/pi-coding-agent/src`;
try {
	const { SessionManager } = await import(`${src}/session/session-manager.ts`);
	const { ContextNotesTool } = await import(`${src}/tools/context-notes.ts`);
	const { Settings } = await import(`${src}/config/settings.ts`);
	const { getContextNotesProjection, createContextNotesMessage } = await import(`${src}/session/context-notes.ts`);
	const settings = Settings.isolated({ "compaction.experimentalContextManagement": true });
	const usage = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, totalTokens: 0, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } };
	const assistant = (content: object[], stopReason: string) => ({ role: "assistant", content, api: "mock", provider: "mock", model: "m", usage, stopReason, timestamp: 2 });
	const call = { type: "toolCall", id: "call-1", name: "bash", arguments: { command: "make release" } };
	const rollover = { details: { kind: "experimental-context-rollover", version: 1 } };
	const fence = (data: object) => "```context-notes-index\n" + JSON.stringify({ version: 1, ...data }) + "\n```";
	const open = { id: "t-open", summary: "Package the second release", status: "open", source: "request:1", next_actions: "Sign package" };
	const done = { id: "t-done", summary: "Profiled the first release build", status: "completed", source: "perf:1" };
	const c = { id: "c-1", text: "Keep release builds offline", status: "active", source: "request:1", supersedes: [] };
	const decisions = [{ id: "d-old", summary: "Ship the debug layout first", status: "superseded", source: "design:1", supersedes: [] },
		{ id: "d-new", summary: "Ship the faster layout only", status: "current", source: "design:2", supersedes: ["d-old"] }];
	const session = (answered: boolean) => {
		const sm = SessionManager.create(root, join(root, `sessions-${answered}`));
		sm.appendMessage({ role: "user", content: "Ship release v2", timestamp: 1 });
		const kept = sm.appendMessage(assistant([call], "toolUse"));
		sm.appendMessage({ role: "toolResult", toolCallId: "call-1", toolName: "bash", content: [{ type: "text", text: "BUILD-LOG-7731" }], isError: false, timestamp: 3 });
		if (answered) sm.appendMessage(assistant([{ type: "text", text: "Shipped v2 and tagged it." }], "stop"));
		return { sm, kept };
	};
	const { sm, kept } = session(true);
	const tool = new ContextNotesTool({ settings, sessionManager: sm, getSessionId: () => sm.getSessionId() });
	const save = async (data: object) => (await tool.execute("notes", { text: fence(data) })).content[0].text as string;
	await save({ constraints: [c], topics: [open, done], decisions });
	sm.appendCompaction("rollover", undefined, kept, 1000, rollover);
	const head = createContextNotesMessage(getContextNotesProjection(sm.getBranch()).head).content as string;
	assert.ok(head.includes("Sign package") && head.includes("c-1") && head.includes("d-new"), "head keeps live records");
	assert.ok(!head.includes("Profiled the first") && !head.includes("debug layout") && head.includes("2 closed records omitted"), "head omits closed records");
	assert.match((await tool.execute("notes", {})).content[0].text, /Profiled the first release build/);
	const messages = sm.buildSessionContext().messages;
	const wire = JSON.stringify(messages);
	assert.ok(!wire.includes("BUILD-LOG-7731") && !messages.some(m => m.role === "toolResult"), "finished turn work is not replayed");
	assert.equal(wire.split("Shipped v2 and tagged it.").length, 2, "final answer appears once");
	assert.ok(wire.includes("Ship release v2"), "answered request is retained");
	await save({ topics: [{ id: "t-open", progress: "Signed with release key" }] });
	const update = createContextNotesMessage(getContextNotesProjection(sm.getBranch()).updates.at(-1)).content as string;
	assert.ok(update.includes("Signed with release key") && !update.includes("Keep release builds offline") && update.length < head.length, "save delivers changes only");
	await save({ topics: [{ id: "t-open", status: "completed" }, { ...open, id: "t-next" }] });
	const closed = createContextNotesMessage(getContextNotesProjection(sm.getBranch()).updates.at(-1)).content as string;
	assert.ok(/Closed: t-open/.test(closed) && closed.includes("t-next"), "closing a topic is reported by id");
	let [n, receipt] = [0, ""];
	const step = (i: number) => ({ id: `w-${i}`, summary: `Archived optimization step ${i} with benchmark evidence`, status: "completed", source: `bench:${i}` });
	while (n < 400 && !receipt.includes("Removed the oldest closed records")) receipt = await save({ topics: [step(n++)] });
	const full = JSON.parse((await tool.execute("notes", {})).content[0].text.split("\n")[1]);
	assert.ok(/fit 16384 bytes: t-done\b/.test(receipt), `oldest closed record is removed first: ${receipt}`);
	assert.ok(full.topics.some((t: { id: string }) => t.id === "t-next") && full.constraints[0]?.id === "c-1" && full.decisions.some((d: { id: string }) => d.id === "d-new"), "live records survive");
	const busy = session(false);
	busy.sm.appendCompaction("rollover", undefined, busy.kept, 1000, rollover);
	assert.ok(JSON.stringify(busy.sm.buildSessionContext().messages).includes("BUILD-LOG-7731"), "mid-task rollover keeps its tail");
	await sm.close();
	await busy.sm.close();
	console.log("PASS context-noise");
} catch (error) {
	console.log(`FAIL context-noise: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
} finally {
	rmSync(root, { recursive: true, force: true });
}
