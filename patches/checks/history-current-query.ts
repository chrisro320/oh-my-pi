import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const NM = process.argv[2];
if (!NM) {
	console.log("FAIL history-current-query: missing node_modules directory argument");
	process.exit(1);
}
const root = mkdtempSync(join(tmpdir(), "omp-history-current-query-"));
process.env.HOME = join(root, "home");
mkdirSync(process.env.HOME, { recursive: true });

const AG = `${NM}/@oh-my-pi/pi-coding-agent`;
const AI = `${NM}/@oh-my-pi/pi-ai`;
const { createMockModel } = await import(`${AI}/src/providers/mock.ts`);
const { InternalUrlRouter } = await import(`${AG}/src/internal-urls/router.ts`);

const entry = (id: string, parentId: string | null, sec: number, message: Record<string, unknown>) => ({
	type: "message",
	id,
	parentId,
	timestamp: new Date(1700000000000 + sec * 1000).toISOString(),
	message: { ...message, timestamp: 1700000000000 + sec * 1000 },
});
const branch = [
	entry("u1", null, 1, { role: "user", content: "first turn alpha" }),
	entry("a1", "u1", 2, {
		role: "assistant",
		content: [
			{ type: "thinking", thinking: "secret-cot-one" },
			{ type: "text", text: "reply alpha" },
		],
	}),
	entry("u2", "a1", 61, { role: "user", content: "second turn beta" }),
	entry("a2", "u2", 62, { role: "assistant", content: [{ type: "text", text: `reply beta ${"x".repeat(1200)}` }] }),
	entry("u3", "a2", 121, { role: "user", content: "third turn gamma" }),
	entry("a3", "u3", 122, { role: "assistant", content: [{ type: "text", text: `reply gamma ${"y".repeat(1200)}` }] }),
];

try {
	const router = InternalUrlRouter.instance();
	const thinkingModel = createMockModel({ responses: [] });
	const ctxNoThinking = { experimentalContextManagement: true, getSessionBranch: () => branch } as never;
	const ctxWithThinking = {
		experimentalContextManagement: true,
		getSessionBranch: () => branch,
		session: { getActiveModel: () => thinkingModel },
	} as never;

	const qFull = await router.resolve("history://current/full?turns=-3&budget=5000", ctxNoThinking);
	assert.ok(qFull.content.includes("first turn alpha"), "turns=-3 must select turn 1");
	assert.equal(qFull.content.includes("third turn gamma"), false, "turns=-3 must not include turn 3");
	assert.equal(qFull.content.includes("secret-cot-one"), false, "reader without thinking must omit thinking");

	const qRange = await router.resolve("history://current/full?turns=-2,-1&budget=800", ctxNoThinking);
	assert.ok(qRange.content.includes("second turn beta") && qRange.content.includes("third turn gamma"));
	assert.equal(qRange.content.includes("first turn alpha"), false, "turns=-2,-1 must exclude turn 1");
	assert.ok(qRange.content.length <= 800, `budget=800 must cap output length, got ${qRange.content.length}`);

	const qDetail = await router.resolve("history://current/full?detail=thinking:full", ctxNoThinking);
	assert.equal(qDetail.content.includes("secret-cot-one"), false, "detail=thinking:full must omit thinking for non-thinking reader");
	const qDetailThink = await router.resolve("history://current/full?detail=thinking:full", ctxWithThinking);
	assert.ok(qDetailThink.content.includes("secret-cot-one"), "detail=thinking:full must include thinking for thinking reader");

	const qBare = await router.resolve("history://current?turns=-1", ctxNoThinking);
	assert.ok(qBare.content.includes("third turn gamma") && !qBare.content.includes("first turn alpha"));

	const rawFull = await router.resolve("history://current/full", ctxNoThinking);
	assert.ok(rawFull.content.includes("## Entry u1"), "bare history://current/full must keep raw entry format");

	await assert.rejects(() => router.resolve("history://current/full?bogus=1", ctxNoThinking), /Invalid history:\/\/current query parameter/);
	await assert.rejects(() => router.resolve("history://current/full#sec", ctxNoThinking), /Invalid history:\/\/current route/);
	console.log("PASS history-current-query");
} catch (error) {
	console.log(`FAIL history-current-query: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
} finally {
	rmSync(root, { recursive: true, force: true });
}
