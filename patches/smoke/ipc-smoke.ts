/** Actual selected native addon round trip AND target daemon ping/shutdown. */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { readFileSync, realpathSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
const runtime = process.env.OMP_SMOKE_RUNTIME;
assert.ok(runtime && path.isAbsolute(runtime));
assert.ok(realpathSync(import.meta.filename).startsWith(`${runtime}/`), "probe must live inside selected tree");
const nm = `${runtime}/node_modules/@oh-my-pi`;
const release: unknown = JSON.parse(readFileSync(`${nm}/pi-coding-agent/package.json`, "utf8")).version;
assert.equal(typeof release, "string", "selected runtime must report its release");
interface NativeConnection { start(onLine: (line: string) => void, onClose: (reason: string | null) => void): void; send(frame: string): boolean; end(): void; destroy(): void }
// Runtime-selected import: the addon path is only known at run time.
const nativePath = `${nm}/pi-natives/native/index.js`;
console.error(`OMP_SMOKE_IMPORT ${import.meta.resolve(nativePath)}`);
const { IpcConnection, IpcServer, ipcEndpoint } = await import(nativePath);
const socketDir = await mkdtemp(path.join(tmpdir(), "omp-native-ipc-"));
let server: { close(): Promise<void> } | undefined;
let client: NativeConnection | undefined;
const accepted = new Set<NativeConnection>();
try {
	const endpoint = ipcEndpoint(socketDir, "sandbox-smoke");
	const nonce = randomUUID();
	let received: string | undefined;
	server = await IpcServer.listen(endpoint, { framing: "lines" }, (connection: NativeConnection) => {
		accepted.add(connection);
		connection.start((line: string) => { received = line; connection.send(`ack:${line}`); }, () => {});
	});
	const active: NativeConnection = await IpcConnection.connect(endpoint, { framing: "lines", timeoutMs: 3_000 });
	client = active;
	const { promise, resolve, reject } = Promise.withResolvers<string>();
	const timer = setTimeout(() => reject(new Error("native IPC reply timeout")), 5_000);
	active.start((line: string) => { clearTimeout(timer); resolve(line); }, (reason: string | null) => {
		clearTimeout(timer);
		reject(new Error(reason ?? "native IPC closed before reply"));
	});
	assert.equal(active.send(`hello:${nonce}`), true);
	const reply = await promise;
	assert.equal(received, `hello:${nonce}`);
	assert.equal(reply, `ack:hello:${nonce}`);
	console.log("OMP_NATIVE_ROUNDTRIP_OBSERVED");
} finally {
	client?.end();
	client?.destroy();
	for (const connection of accepted) connection.destroy();
	await server?.close();
	await rm(socketDir, { recursive: true, force: true });
}
const daemonPath = `${nm}/pi-coding-agent/src/daemon/client.ts`;
console.error(`OMP_SMOKE_IMPORT ${import.meta.resolve(daemonPath)}`);
const { isolateDaemonForSmokeTest, smokeTestDaemon } = await import(daemonPath);
// Private daemon runtime dir; cleanup shuts that daemon down and removes the dir.
const cleanupDaemon = await isolateDaemonForSmokeTest();
try {
	await smokeTestDaemon();
} finally {
	await cleanupDaemon();
}
console.log(`OMP_${release as string}_NATIVE_BROKER_OBSERVED`);
