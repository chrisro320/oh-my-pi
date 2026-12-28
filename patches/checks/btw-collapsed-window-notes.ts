import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) { console.log("FAIL btw-collapsed-window-notes: missing node_modules directory argument"); process.exit(1); }
const root = mkdtempSync(join(tmpdir(), "omp-btw-window-"));
const cwd = join(root, "work"), sessionDir = join(root, "sessions");
mkdirSync(cwd, { recursive: true }); mkdirSync(sessionDir, { recursive: true });

const AG = `${NM}/@oh-my-pi/pi-coding-agent`;
const { BtwController } = await import(`${AG}/src/modes/controllers/btw-controller.ts`);
const { BtwHistoryStore } = await import(`${AG}/src/session/btw-history.ts`);
const { SessionManager } = await import(`${AG}/src/session/session-manager.ts`);
const { Settings } = await import(`${AG}/src/config/settings.ts`);

const mkAssistant = (timestamp: number, text: string) => ({
	role: "assistant" as const, content: [{ type: "text" as const, text }],
	api: "anthropic-messages" as const, provider: "anthropic", model: "claude",
	usage: { input: 1, output: 1, cacheRead: 0, cacheWrite: 0, totalTokens: 2, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0 } },
	stopReason: "stop" as const, timestamp,
});
const mkRecord = (id: string, leafId: string | null, createdAt: number) => ({
	id, leafId, question: `q-${id}`, answer: `a-${id}`, status: "complete" as const, createdAt, updatedAt: createdAt + 1,
});

try {
	const sm = SessionManager.create(cwd, sessionDir);
	const u0 = sm.appendMessage({ role: "user" as const, content: "old", timestamp: 1000 });
	sm.appendMessage(mkAssistant(1100, "old reply"));
	const a1 = sm.appendMessage(mkAssistant(2000, "mid-turn"));
	const u1Msg = { role: "user" as const, content: "kept", timestamp: 2100 };
	const u1 = sm.appendMessage(u1Msg);
	const comp = sm.appendCompaction("summary", "short", a1, 10000);
	const a2Msg = mkAssistant(2200, "new window");
	sm.appendMessage(a2Msg);
	await sm.ensureOnDisk();

	const store = await BtwHistoryStore.open(sm.getArtifactsDir() ?? undefined);
	for (const rec of [mkRecord("b-root", null, 900), mkRecord("b-old", u0, 1050), mkRecord("b-mid", a1, 2050), mkRecord("b-kept", u1, 2150), mkRecord("b-post", comp, 2180)]) {
		await store.upsert(rec);
	}

	const u1Block = { id: "msg-u1" }, a2Block = { id: "msg-a2" };
	let blocks: Array<{ id: string; noteId?: string }> = [u1Block, a2Block];
	const transcriptBlocks = new WeakMap<object, { id: string }>([[u1Msg, u1Block], [a2Msg, a2Block]]);
	const settings = Settings.isolated({ "display.collapseCompacted": true });
	type CardNode = { children(): CardNode[]; props(): unknown };
	const ctx = {
		settings, session: { sessionManager: sm }, sessionManager: sm, transcriptBlocks, focusedAgentId: undefined, collabGuest: false,
		figureDisplay: { showImages: () => false, renderSvg: () => false, renderEmbeds: () => false, figureCell: () => undefined },
		shell: {
			native: () => true,
			dock: { slot: () => ({ clear() {} }) },
			transcript: { blocks: () => blocks, remove: (b: { id: string }) => { blocks = blocks.filter(x => x !== b); } },
		},
		present: (render: () => CardNode, opts?: { before?: { id: string } }) => {
			const match = JSON.stringify(render().children().flatMap(row => row.children().map(c => c.props()))).match(/q-(b-[a-z-]+)/);
			const blk = { id: `note-${match?.[1] ?? "unknown"}`, noteId: match?.[1] };
			const idx = opts?.before ? blocks.indexOf(opts.before) : -1;
			if (idx >= 0) blocks.splice(idx, 0, blk);
			else blocks.push(blk);
			return blk;
		},
	};
	const noteIds = () => blocks.filter(b => b.noteId).map(b => b.noteId);
	const controller = new BtwController(ctx as never);

	await controller.placeNotes();
	assert.deepEqual(noteIds(), ["b-kept", "b-post"], "collapsed window must hide pre-compaction, root, and trimmed mid-turn btw notes");
	ctx.settings = Settings.isolated({ "display.collapseCompacted": false });
	blocks = [u1Block, a2Block];
	await controller.placeNotes();
	assert.deepEqual(noteIds(), ["b-root", "b-old", "b-mid", "b-kept", "b-post"], "uncollapsed view must restore all branch btw notes");
	ctx.settings = Settings.isolated({ "display.collapseCompacted": true });
	await controller.placeNotes();
	assert.deepEqual(noteIds(), ["b-kept", "b-post"], "re-collapsing must remove out-of-window btw notes from transcript");
	const rb = sm.appendResetBoundary();
	await store.upsert(mkRecord("b-reset", rb, 3000));
	blocks = [];
	await new BtwController(ctx as never).placeNotes();
	assert.deepEqual(noteIds(), ["b-reset"], "reset_boundary must hide earlier notes while keeping post-reset notes");
	console.log("PASS btw-collapsed-window-notes");
} catch (error) {
	console.log(`FAIL btw-collapsed-window-notes: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
} finally {
	rmSync(root, { recursive: true, force: true });
}
