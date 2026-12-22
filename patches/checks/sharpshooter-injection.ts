import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const root = mkdtempSync(join(tmpdir(), "omp-sharpshooter-"));
const src = `${process.argv[2]}/@oh-my-pi/pi-coding-agent/src`;
try {
	const { sharpshooterBackend, releaseSharpshooterSession } = await import(`${src}/sharpshooter/backend.ts`);
	const { sharpshooterMemoryFilePath } = await import(`${src}/sharpshooter/paths.ts`);
	const { Settings } = await import(`${src}/config/settings.ts`);
	const settings = Settings.isolated({});
	const agentDir = join(root, "agent");
	const cwd = join(root, "project");
	mkdirSync(cwd, { recursive: true });
	const write = (body: string) => {
		const file = sharpshooterMemoryFilePath(agentDir, cwd, "product.md");
		mkdirSync(dirname(file), { recursive: true });
		writeFileSync(file, body);
	};
	const session = (id: string) => ({ sessionId: id }) as never;
	const manager = (id: string) => ({ getSessionId: () => id }) as never;
	const build = (id: string, viaManager = false) =>
		sharpshooterBackend.buildDeveloperInstructions(
			agentDir,
			cwd,
			settings,
			viaManager ? undefined : session(id),
			0,
			viaManager ? manager(id) : undefined,
		);
	write("first decision");
	const first = await build("s1");
	assert.ok(first?.includes("first decision"), "injection renders the memory files");
	write("second decision");
	assert.equal(await build("s1"), first, "a mid-session memory rewrite keeps the session's first injection");
	assert.equal(await build("s1", true), first, "the first rebuild keyed by session manager reads the same snapshot");
	const next = await build("s2");
	assert.ok(next?.includes("second decision") && !next.includes("first decision"), "a new session reads current memory");
	releaseSharpshooterSession(session("s1"));
	assert.ok((await build("s1"))?.includes("second decision"), "a released session re-reads current memory");
	await sharpshooterBackend.clear(agentDir, cwd);
	assert.equal(await build("s1"), undefined, "clear drops the session snapshot");
	assert.equal(await build("s2"), undefined, "clear drops every snapshot of the bank");
	console.log("PASS sharpshooter-injection");
} catch (error) {
	console.log(`FAIL sharpshooter-injection: ${error instanceof Error ? error.message : String(error)}`);
	process.exitCode = 1;
} finally {
	rmSync(root, { recursive: true, force: true });
}
