/**
 * 0090: an Anthropic OAuth rotation must persist the new access/refresh pair
 * even when the caller stops waiting, using a fake token endpoint and a temp store.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const nm = process.argv[2];
if (!nm) {
	console.error("FAIL oauth-refresh: usage: bun oauth-refresh.ts <node_modules-dir>");
	process.exit(1);
}
// Isolate every credential path before the auth modules read HOME.
const home = mkdtempSync(join(tmpdir(), "omp-oauth-check-home-"));
for (const [key, sub] of [
	["XDG_CONFIG_HOME", "config"],
	["XDG_DATA_HOME", "data"],
	["XDG_CACHE_HOME", "cache"],
	["XDG_STATE_HOME", "state"],
]) process.env[key] = join(home, sub);
process.env.HOME = home;
const dir = mkdtempSync(join(tmpdir(), "omp-oauth-check-db-"));
let failure: string | undefined;

try {
	// Runtime-selected tree under test; a static specifier cannot name it.
	const { AuthStorage, SqliteAuthCredentialStore } = await import(`${nm}/@oh-my-pi/pi-ai/src/auth-storage.ts`);
	const store = await SqliteAuthCredentialStore.open(join(dir, "auth.db"));
	const auth = new AuthStorage(store);
	await auth.credentials.upsert("anthropic", {
		type: "oauth",
		access: "access-s1",
		refresh: "refresh-s1",
		expires: Date.now() - 60_000,
		accountId: "acct-s",
		email: "s@example.com",
	});
	const id = store.listAuthCredentials("anthropic").find(entry => entry.credential.refresh === "refresh-s1")?.id;
	assert.ok(id !== undefined, "seeded credential row must be readable");

	const hangIdentity = Promise.withResolvers<void>();
	const tokenServed = Promise.withResolvers<void>();
	let tokenPosts = 0;
	globalThis.fetch = (async (input: string | URL | Request) => {
		const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
		if (url.includes("/v1/oauth/token")) {
			tokenPosts++;
			const response = new Response(
				JSON.stringify({ access_token: "access-s2", refresh_token: "refresh-s2", expires_in: 3600 }),
				{ status: 200, headers: { "content-type": "application/json" } },
			);
			tokenServed.resolve();
			return response;
		}
		if (url.includes("claude_cli/bootstrap")) {
			// The pristine refresh blocks on identity bootstrap after the rotation;
			// keep it hanging so the rotation cannot be dropped unnoticed.
			await hangIdentity.promise;
			return new Response("unavailable", { status: 503 });
		}
		throw new Error(`unexpected fetch: ${url}`);
	}) as typeof fetch;

	const caller = new AbortController();
	const refresh = auth.oauth.refresh(id, caller.signal).catch(() => undefined);
	await tokenServed.promise;
	await Bun.sleep(50);
	caller.abort();
	await refresh;

	let credential = store.listAuthCredentials("anthropic").find(entry => entry.id === id)?.credential;
	for (let attempt = 0; attempt < 80 && credential?.refresh !== "refresh-s2"; attempt++) {
		await Bun.sleep(25);
		credential = store.listAuthCredentials("anthropic").find(entry => entry.id === id)?.credential;
	}
	assert.equal(credential?.access, "access-s2", "rotated access token was not persisted");
	assert.equal(credential?.refresh, "refresh-s2", "rotated refresh token was not persisted");
	assert.equal(tokenPosts, 1, "the rotation must be exchanged exactly once");
	console.log("PASS oauth-refresh");
	auth.close();
} catch (error) {
	failure = (error instanceof Error ? error.message : String(error)).split("\n")[0];
}
[dir, home].forEach(path => rmSync(path, { recursive: true, force: true }));
if (failure) {
	console.log(`FAIL oauth-refresh: ${failure}`);
	process.exit(1);
}
