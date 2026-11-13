/**
 * Throwaway evidence script (not a registered gate): proves that on the pristine
 * 18.20.0 runtime `google-antigravity` follows upstream — it is no longer paused,
 * a new login first shows the upstream `login-warning`, and the retired local
 * patches 0014 (deterministic antigravity ids) / 0054 (envelope `requestType`)
 * leave no behaviour behind. 18.18.6 is the control: the same request is refused
 * because its auth rules still pause the provider.
 *
 * Every part runs in its own `bwrap --unshare-net` sandbox with a private HOME;
 * the transport is a capturing fetch, so no request leaves the process. Run one
 * part per sandbox and let the script merge its section into the report:
 *
 *   bwrap ... bun s-antigravity-evidence.ts --part p1 --sandbox-command "<cmd>"
 *
 * Output: `research/s-antigravity-evidence.json` (sections keyed by part).
 */

import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const PROVIDER = "google-antigravity";
const MODEL_ID = "claude-opus-4-6";
const MODEL_PROVIDER = "google-antigravity";
const LIVE_HOME_PREFIX = "/home/chris";

/** Minimal structural surfaces of the two runtime trees; see {@link loadRuntime}. */
interface AssistantMessageLike {
	stopReason?: string;
	errorMessage?: string;
	content?: { type: string; text?: string }[];
}

interface StreamHandleLike {
	result(): Promise<AssistantMessageLike>;
}

interface CapturedRequest {
	method: string;
	url: string;
	headers: Record<string, string>;
	body?: string;
}

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

interface StreamOptionsLike {
	apiKey?: string;
	fetch?: FetchLike;
	signal?: AbortSignal;
	providerSessionState?: Map<string, unknown>;
}

interface AuthStoreLike {
	upsertAuthCredential(provider: string, credential: Record<string, unknown>): Promise<unknown>;
	close(): void;
}

interface OAuthLoginControllerLike {
	onAuth(info: { url: string; launchUrl?: string }): void;
	onProgress?(message: string): void;
	onPrompt(prompt: { message: string }): Promise<string>;
	signal?: AbortSignal;
	fetch?: FetchLike;
}

interface AuthStorageLike {
	credentials: { reload(): Promise<void> | void };
	keys: { get(provider: string, sessionId?: string): Promise<string | undefined> };
	oauth: {
		login(provider: string, ctrl: OAuthLoginControllerLike): Promise<unknown>;
		accounts(provider: string, sessionId?: string): Record<string, unknown>[];
	};
	close(): void;
}

interface AiModule {
	stream(model: unknown, context: unknown, options?: StreamOptionsLike): StreamHandleLike;
	AuthStorage: new (store: AuthStoreLike) => AuthStorageLike;
	SqliteAuthCredentialStore: { open(path: string): Promise<AuthStoreLike> };
}

interface CatalogModule {
	getBundledModel(provider: string, modelId: string): unknown;
	getBundledModels(provider: string): { id: string; api: string; provider: string; baseUrl?: string }[];
}

interface OAuthRegistryModule {
	providerPauseReason(provider: string): string | undefined;
	loginRiskWarning(provider: string): string | undefined;
	getOAuthProviders(): { id: string; name: string; available: boolean }[];
}

interface LoadedRuntime {
	root: string;
	versions: { piAi: string; piCatalog: string };
	ai: AiModule;
	catalog: CatalogModule;
	oauth: OAuthRegistryModule;
	providerSource: string;
	authRulesSource: string;
}

interface Check {
	name: string;
	ok: boolean;
	expected: string;
	actual: string;
}

interface Recorder {
	checks: Check[];
	observed: Record<string, unknown>;
	check(name: string, ok: boolean, expected: unknown, actual: unknown): void;
	note(key: string, value: unknown): void;
}

function recorder(): Recorder {
	const checks: Check[] = [];
	const observed: Record<string, unknown> = {};
	return {
		checks,
		observed,
		check(name, ok, expected, actual) {
			checks.push({ name, ok, expected: render(expected), actual: render(actual) });
		},
		note(key, value) {
			observed[key] = value;
		},
	};
}

function render(value: unknown): string {
	if (typeof value === "string") return value;
	if (value instanceof Error) return `${value.name}: ${value.message}`;
	try {
		return JSON.stringify(value) ?? String(value);
	} catch {
		return String(value);
	}
}

function cliValue(name: string, fallback?: string): string | undefined {
	const index = process.argv.indexOf(`--${name}`);
	if (index < 0) return fallback;
	const value = process.argv[index + 1];
	return value === undefined || value.startsWith("--") ? fallback : value;
}

async function readText(path: string): Promise<string> {
	return readFile(path, "utf8");
}

async function readJson<T>(path: string): Promise<T | undefined> {
	try {
		return JSON.parse(await readText(path)) as T;
	} catch {
		return undefined;
	}
}

async function packageVersion(root: string, pkg: string): Promise<string> {
	const parsed = JSON.parse(await readText(`${root}/node_modules/@oh-my-pi/${pkg}/package.json`)) as { version?: string };
	return parsed.version ?? "unknown";
}

/**
 * Load the runtime selected on the command line. The package tree is a run-time
 * choice (one script exercises both registered versions), so the specifiers are
 * dynamic; the structural surfaces above mirror the reviewed export shapes.
 */
async function loadRuntime(root: string): Promise<LoadedRuntime> {
	const ai = (await import(`${root}/node_modules/@oh-my-pi/pi-ai/src/index.ts`)) as unknown as AiModule;
	const catalog = (await import(`${root}/node_modules/@oh-my-pi/pi-catalog/src/index.ts`)) as unknown as CatalogModule;
	const oauth = (await import(
		`${root}/node_modules/@oh-my-pi/pi-ai/src/registry/oauth/index.ts`
	)) as unknown as OAuthRegistryModule;
	return {
		root,
		versions: { piAi: await packageVersion(root, "pi-ai"), piCatalog: await packageVersion(root, "pi-catalog") },
		ai,
		catalog,
		oauth,
		providerSource: await readText(`${root}/node_modules/@oh-my-pi/pi-ai/src/providers/google-gemini-cli.ts`),
		authRulesSource: await readText(
			`${root}/node_modules/@oh-my-pi/pi-catalog/src/compat/rules/auth/google-antigravity.kdl`,
		),
	};
}

function assertPrivateHome(): string {
	const home = process.env.HOME ?? "";
	if (home.length === 0) throw new Error("HOME is unset; every part needs a private HOME");
	if (home === LIVE_HOME_PREFIX || home.startsWith(`${LIVE_HOME_PREFIX}/`)) {
		throw new Error(`refusing to run with the live HOME (${home}); use a private HOME under /var/tmp`);
	}
	return home;
}

/** Offline self-check: with `--unshare-net` this must fail; a success would mean the sandbox leaked a network. */
async function networkProbe(): Promise<{ denied: boolean; detail: string }> {
	try {
		const response = await fetch("https://example.com/", { signal: AbortSignal.timeout(2500) });
		return { denied: false, detail: `reachable: HTTP ${response.status}` };
	} catch (error) {
		return { denied: true, detail: render(error) };
	}
}

function headersToRecord(headers: HeadersInit | undefined): Record<string, string> {
	const out: Record<string, string> = {};
	if (headers === undefined) return out;
	if (headers instanceof Headers) {
		for (const [key, value] of headers.entries()) out[key] = value;
		return out;
	}
	if (Array.isArray(headers)) {
		for (const [key, value] of headers) out[String(key)] = String(value);
		return out;
	}
	for (const [key, value] of Object.entries(headers)) out[key] = String(value);
	return out;
}

function headerValue(headers: Record<string, string>, name: string): string | undefined {
	const wanted = name.toLowerCase();
	for (const [key, value] of Object.entries(headers)) {
		if (key.toLowerCase() === wanted) return value;
	}
	return undefined;
}

function sseResponse(text: string): Response {
	const chunk = {
		response: {
			candidates: [{ content: { role: "model", parts: [{ text }] }, finishReason: "STOP" }],
			usageMetadata: { promptTokenCount: 3, candidatesTokenCount: 1, totalTokenCount: 4 },
		},
	};
	return new Response(`data: ${JSON.stringify(chunk)}\n\n`, {
		status: 200,
		headers: { "content-type": "text/event-stream" },
	});
}

/** Transport stand-in: records every attempt and answers locally. Nothing reaches a socket. */
function capturingFetch(captured: CapturedRequest[]): FetchLike {
	return async (input, init) => {
		const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
		const method = init?.method ?? (input instanceof Request ? input.method : "GET");
		const body = init?.body;
		// The provider may hand the transport a Request (headers on the request) or
		// a URL + init; record both sides so the evidence shows what was sent.
		const requestHeaders = input instanceof Request ? headersToRecord(input.headers) : {};
		captured.push({
			method,
			url,
			headers: { ...requestHeaders, ...headersToRecord(init?.headers) },
			body: typeof body === "string" ? body : undefined,
		});
		// Upstream bounces the version manifest off the same fetch before the POST.
		if (method !== "POST") return new Response("version: 9.9.9\n", { status: 200 });
		return sseResponse("ok");
	};
}

function syntheticApiKey(projectId = "fake-project"): string {
	return JSON.stringify({
		token: "fake-access-token",
		projectId,
		expiresAt: Date.now() + 3_600_000,
		email: "fake@example.invalid",
	});
}

function syntheticOAuthCredential(): Record<string, unknown> {
	return {
		type: "oauth",
		access: "fake-access-token",
		refresh: "fake-refresh-token",
		expires: Date.now() + 3_600_000,
		projectId: "fake-project",
		email: "fake@example.invalid",
	};
}

async function openAuthStorage(runtime: LoadedRuntime, home: string, leaf: string): Promise<AuthStorageLike> {
	const store = await runtime.ai.SqliteAuthCredentialStore.open(join(home, ".omp", "agent", `${leaf}.db`));
	await store.upsertAuthCredential(PROVIDER, syntheticOAuthCredential());
	const auth = new runtime.ai.AuthStorage(store);
	await auth.credentials.reload();
	return auth;
}

async function streamModel(
	runtime: LoadedRuntime,
	text: string,
	captured: CapturedRequest[],
	state?: Map<string, unknown>,
): Promise<{ message: AssistantMessageLike | undefined; error: Error | undefined; body: Record<string, unknown> | undefined }> {
	const model = runtime.catalog.getBundledModel(MODEL_PROVIDER, MODEL_ID);
	const options: StreamOptionsLike = { apiKey: syntheticApiKey(), fetch: capturingFetch(captured) };
	if (state) options.providerSessionState = state;
	let message: AssistantMessageLike | undefined;
	let error: Error | undefined;
	try {
		message = await runtime.ai.stream(model, { messages: [{ role: "user", content: text }] }, options).result();
	} catch (failure) {
		error = failure instanceof Error ? failure : new Error(String(failure));
	}
	const post = captured.find(entry => entry.method === "POST");
	const body = post?.body === undefined ? undefined : (JSON.parse(post.body) as Record<string, unknown>);
	return { message, error, body };
}

/** Replica of the pristine upstream derivation (`deriveSignedDecimalFromHash`) for cross-checks. */
function upstreamSessionId(text: string): string {
	const digest = createHash("sha256").update(text).digest();
	let value = 0n;
	for (let index = 0; index < 8; index += 1) value = (value << 8n) | BigInt(digest[index] ?? 0);
	return `-${(value & ((1n << 63n) - 1n)).toString()}`;
}

function kdlString(source: string, directive: string): string | undefined {
	const match = new RegExp(`^\\s*${directive}\\s+"((?:[^"\\\\]|\\\\.)*)"`, "m").exec(source);
	return match?.[1]?.replace(/\\"/g, '"');
}

function requestObject(body: Record<string, unknown> | undefined): Record<string, unknown> | undefined {
	const request = body?.request;
	return request !== null && typeof request === "object" ? (request as Record<string, unknown>) : undefined;
}

function labelsOf(body: Record<string, unknown> | undefined): Record<string, string> | undefined {
	const labels = requestObject(body)?.labels;
	return labels !== null && typeof labels === "object" ? (labels as Record<string, string>) : undefined;
}

async function part1(runtime: LoadedRuntime, home: string): Promise<Recorder> {
	const rec = recorder();
	const probe = await networkProbe();
	rec.note("networkProbe", probe);
	rec.check("sandbox denies network", probe.denied, "fetch fails (no route/name resolution)", probe.detail);

	const pause = runtime.oauth.providerPauseReason(PROVIDER);
	rec.check("18.20.0 provider is not paused", pause === undefined, "undefined", pause);

	const listed = runtime.oauth.getOAuthProviders().find(entry => entry.id === PROVIDER);
	rec.note("loginListEntry", listed);
	rec.check("provider listed as a login choice", listed !== undefined, "one entry", render(listed));

	const auth = await openAuthStorage(runtime, home, "p1-auth");
	try {
		const apiKey = await auth.keys.get(PROVIDER, "evidence-session");
		rec.note("apiKeyPrefix", typeof apiKey === "string" ? apiKey.slice(0, 48) : apiKey);
		let parsed: Record<string, unknown> | undefined;
		try {
			parsed = typeof apiKey === "string" ? (JSON.parse(apiKey) as Record<string, unknown>) : undefined;
		} catch {
			parsed = undefined;
		}
		rec.check("stored login resolves to a usable credential", typeof apiKey === "string", "api-key bytes", typeof apiKey);
		rec.check(
			"resolved credential carries the synthetic token + project",
			parsed?.token === "fake-access-token" && parsed?.projectId === "fake-project",
			{ token: "fake-access-token", projectId: "fake-project" },
			parsed,
		);
		const accounts = auth.oauth.accounts(PROVIDER);
		rec.note("accounts", accounts);
		rec.check("stored account is listed", accounts.length === 1, "1 account", accounts.length);
	} finally {
		auth.close();
	}

	const captured: CapturedRequest[] = [];
	const result = await streamModel(runtime, "hello from the antigravity evidence probe", captured);
	rec.note(
		"captured",
		captured.map(entry => ({ method: entry.method, url: entry.url, headers: entry.headers })),
	);
	rec.note("streamStopReason", result.message?.stopReason);
	rec.note("streamContent", result.message?.content);
	rec.note("streamError", result.error === undefined ? undefined : render(result.error));
	rec.check("request built and dispatched, not refused", result.error === undefined, "no error", render(result.error));
	const post = captured.find(entry => entry.method === "POST");
	rec.check("POST reached the captured transport", post !== undefined, "one POST", captured.length);
	rec.check(
		"POST target is the Antigravity Cloud Code endpoint",
		post !== undefined && post.url.includes("cloudcode-pa.googleapis.com") && post.url.includes("streamGenerateContent"),
		"https://daily-cloudcode-pa.googleapis.com/v1internal:streamGenerateContent?alt=sse",
		post?.url,
	);
	rec.check(
		"request carries the synthetic bearer",
		post !== undefined && headerValue(post.headers, "authorization") === "Bearer fake-access-token",
		"Bearer fake-access-token",
		post === undefined ? undefined : headerValue(post.headers, "authorization"),
	);
	rec.check(
		"offline round trip completed",
		result.message?.stopReason === "stop" && result.message?.content?.[0]?.text === "ok",
		'stopReason "stop" + text "ok"',
		{ stopReason: result.message?.stopReason, content: result.message?.content },
	);
	return rec;
}

interface LoginAttempt {
	prompts: string[];
	progress: string[];
	authUrl?: string;
	fetchCalls: number;
	error?: string;
	resolved: boolean;
}

async function loginAttempt(
	runtime: LoadedRuntime,
	home: string,
	leaf: string,
	answer: string,
	abortOnAuth: boolean,
): Promise<LoginAttempt> {
	const auth = await openAuthStorage(runtime, home, leaf);
	const attempt: LoginAttempt = { prompts: [], progress: [], fetchCalls: 0, resolved: false };
	const controller = new AbortController();
	try {
		await auth.oauth.login(PROVIDER, {
			onAuth: info => {
				attempt.authUrl = info.url;
				if (abortOnAuth) controller.abort(new Error("evidence: stop before any network exchange"));
			},
			onProgress: message => attempt.progress.push(message),
			onPrompt: async prompt => {
				attempt.prompts.push(prompt.message);
				return answer;
			},
			signal: controller.signal,
			fetch: async () => {
				attempt.fetchCalls += 1;
				throw new Error("evidence: transport denied");
			},
		});
		attempt.resolved = true;
	} catch (error) {
		attempt.error = render(error);
	} finally {
		auth.close();
	}
	return attempt;
}

async function part2(runtime: LoadedRuntime, home: string): Promise<Recorder> {
	const rec = recorder();
	const probe = await networkProbe();
	rec.note("networkProbe", probe);
	rec.check("sandbox denies network", probe.denied, "fetch fails (no route/name resolution)", probe.detail);

	const warning = runtime.oauth.loginRiskWarning(PROVIDER);
	const upstreamWarning = kdlString(runtime.authRulesSource, "login-warning");
	rec.note("loginRiskWarning", warning);
	rec.note("kdlLoginWarning", upstreamWarning);
	rec.check("upstream login-warning present", warning !== undefined, "text", warning);
	rec.check("warning text is the upstream kdl value", warning === upstreamWarning, upstreamWarning, warning);

	const refused = await loginAttempt(runtime, home, "p2-no", "no", false);
	rec.note("answerNo", refused);
	rec.check(
		"answer \"no\" is refused after the warning",
		refused.error?.startsWith("LoginCancelledError") === true && !refused.resolved,
		"LoginCancelledError",
		refused.error,
	);
	rec.check("the warning is the first prompt", refused.prompts.length === 1, "1 prompt", refused.prompts.length);
	rec.check(
		"prompt carries the upstream loginWarning + the yes gate",
		warning !== undefined &&
			refused.prompts[0]?.includes(warning) === true &&
			refused.prompts[0]?.includes('Type "yes"') === true,
		'warning text + Type "yes" to accept the risk and continue',
		refused.prompts[0],
	);
	rec.check(
		"answer \"no\" starts no provider login",
		refused.authUrl === undefined && refused.progress.length === 0 && refused.fetchCalls === 0,
		{ authUrl: undefined, progress: 0, fetchCalls: 0 },
		{ authUrl: refused.authUrl, progress: refused.progress.length, fetchCalls: refused.fetchCalls },
	);

	const accepted = await loginAttempt(runtime, home, "p2-yes", "yes", true);
	rec.note("answerYes", accepted);
	rec.check("answer \"yes\" passes the warning", accepted.prompts.length === 1, "1 prompt", accepted.prompts.length);
	rec.check(
		"login proceeds to the browser step",
		typeof accepted.authUrl === "string" && accepted.authUrl.startsWith("https://accounts.google.com/o/oauth2/v2/auth?"),
		"https://accounts.google.com/o/oauth2/v2/auth?...",
		accepted.authUrl,
	);
	rec.check(
		"authorize URL is the upstream client id",
		accepted.authUrl?.includes("client_id=1071006060591-tmhssin2h21lcre235vtolojh4g403e") === true,
		"client_id=1071006060591-...usercontent.com",
		accepted.authUrl?.slice(0, 120),
	);
	rec.check(
		"no network exchange before the stop",
		accepted.fetchCalls === 0,
		"0 transport calls",
		accepted.fetchCalls,
	);
	rec.check(
		"stopped login reports cancellation",
		accepted.error?.startsWith("LoginCancelledError") === true,
		"LoginCancelledError",
		accepted.error,
	);
	return rec;
}

async function part3(runtime: LoadedRuntime, home: string): Promise<Recorder> {
	const rec = recorder();
	const probe = await networkProbe();
	rec.note("networkProbe", probe);

	const pause = runtime.oauth.providerPauseReason(PROVIDER);
	rec.note("pauseReason", pause);
	rec.note("kdlDisabled", kdlString(runtime.authRulesSource, "disabled"));
	rec.check("18.18.6 still pauses the provider", typeof pause === "string" && pause.length > 0, "disabled reason", pause);
	rec.check(
		"pause reason comes from the auth rules",
		pause === kdlString(runtime.authRulesSource, "disabled"),
		kdlString(runtime.authRulesSource, "disabled"),
		pause,
	);

	const captured: CapturedRequest[] = [];
	const result = await streamModel(runtime, "hello from the antigravity evidence probe", captured);
	const errorText = result.error === undefined ? undefined : render(result.error);
	rec.note("streamError", errorText);
	rec.note("captured", captured.map(entry => ({ method: entry.method, url: entry.url })));
	rec.check(
		"request refused as paused",
		errorText?.startsWith("ProviderDisabledError") === true,
		"ProviderDisabledError",
		errorText,
	);
	rec.check("nothing reached the transport", captured.length === 0, "0 attempts", captured.length);

	const auth = await openAuthStorage(runtime, home, "p3-auth");
	try {
		const apiKey = await auth.keys.get(PROVIDER, "evidence-session");
		rec.check("stored login is not usable", apiKey === undefined, "undefined", apiKey);
		const accounts = auth.oauth.accounts(PROVIDER);
		rec.check("stored account is not listed", accounts.length === 0, "0 accounts", accounts.length);
	} finally {
		auth.close();
	}

	const attempt = await loginAttempt(runtime, home, "p3-login", "yes", false);
	rec.note("login", attempt);
	rec.check(
		"new login refused before any prompt",
		attempt.error?.startsWith("ProviderDisabledError") === true && attempt.prompts.length === 0,
		"ProviderDisabledError + 0 prompts",
		{ error: attempt.error, prompts: attempt.prompts.length },
	);
	rec.check("new login exchanges nothing", attempt.fetchCalls === 0, "0 transport calls", attempt.fetchCalls);
	return rec;
}

const ENVELOPE_KEYS = ["project", "requestId", "request", "model", "userAgent"];
const RETIRED_0014_MARKERS = ["deriveDeterministicUuid", "antigravity-trajectory", "antigravity-agent", "sessionKeyOverride", "isEphemeral"];
const UPSTREAM_LABEL_KEYS = [
	"cascade_id",
	"last_execution_id",
	"last_step_index",
	"model_enum",
	"request_id",
	"root_cascade_id",
	"trajectory_id",
	"used_claude",
	"used_claude_conservative",
	"used_non_gemini_model",
];

async function part4(runtime: LoadedRuntime, familiesDir: string): Promise<Recorder> {
	const rec = recorder();

	for (const marker of RETIRED_0014_MARKERS) {
		rec.check(
			`0014 marker "${marker}" absent from the provider`,
			runtime.providerSource.includes(marker) === false,
			"absent",
			runtime.providerSource.includes(marker) ? "present" : "absent",
		);
	}

	// 0014 / 0054 are also absent from the plan itself: no 18.20.0 family patch
	// rewrites the provider file and the retired family has no plan row.
	let patchNames: string[] = [];
	try {
		patchNames = (await readdir(familiesDir)).filter(name => name.endsWith(".patch"));
	} catch (error) {
		rec.note("familiesDirError", render(error));
	}
	const wirePatches: string[] = [];
	for (const name of patchNames) {
		const text = await readText(join(familiesDir, name));
		if (/^\+\+\+ b\/src\/providers\/google-gemini-cli\.ts$/m.test(text)) wirePatches.push(name);
	}
	rec.note("familiesDir", familiesDir);
	rec.note("familyPatchCount", patchNames.length);
	rec.check(
		"no 18.20.0 family patch rewrites the antigravity provider",
		patchNames.length > 0 && wirePatches.length === 0,
		"0 of the family patches touch src/providers/google-gemini-cli.ts",
		{ patches: patchNames.length, wirePatches },
	);
	const planText = patchNames.length === 0 ? "" : await readText(join(familiesDir, "plan.tsv"));
	const antigravityPlanRows = planText
		.split("\n")
		.filter(line => /antigravity/i.test(line) && line.trim().length > 0);
	rec.check(
		"plan carries no antigravity family row",
		antigravityPlanRows.length === 0,
		"no antigravity row in plan.tsv",
		antigravityPlanRows,
	);

	// Same first message twice with no session state: the retired patch derived all
	// three ids from that text, upstream draws agent/trajectory ids at random.
	const textA = "first message alpha";
	const first = await streamModel(runtime, textA, []);
	const second = await streamModel(runtime, textA, []);
	const different = await streamModel(runtime, "first message beta", []);
	rec.note("statelessAlpha1", { sessionId: requestObject(first.body)?.sessionId, labels: labelsOf(first.body) });
	rec.note("statelessAlpha2", { sessionId: requestObject(second.body)?.sessionId, labels: labelsOf(second.body) });
	rec.note("statelessBeta", { sessionId: requestObject(different.body)?.sessionId, labels: labelsOf(different.body) });

	const labelsFirst = labelsOf(first.body);
	const labelsSecond = labelsOf(second.body);
	const labelsDifferent = labelsOf(different.body);
	rec.check(
		"no deterministic trajectory derivation (same text, fresh state → new ids)",
		labelsFirst?.trajectory_id !== undefined && labelsFirst.trajectory_id !== labelsSecond?.trajectory_id,
		"different trajectory_id",
		{ first: labelsFirst?.trajectory_id, second: labelsSecond?.trajectory_id },
	);
	rec.check(
		"no deterministic agent derivation",
		labelsFirst?.cascade_id !== undefined && labelsFirst.cascade_id !== labelsSecond?.cascade_id,
		"different cascade_id",
		{ first: labelsFirst?.cascade_id, second: labelsSecond?.cascade_id },
	);
	rec.check(
		"stateless sessionId is the upstream text derivation",
		requestObject(first.body)?.sessionId === upstreamSessionId(textA) &&
			requestObject(second.body)?.sessionId === upstreamSessionId(textA),
		upstreamSessionId(textA),
		{ first: requestObject(first.body)?.sessionId, second: requestObject(second.body)?.sessionId },
	);
	rec.check(
		"a different first message follows the upstream derivation too",
		requestObject(different.body)?.sessionId === upstreamSessionId("first message beta") &&
			labelsDifferent?.trajectory_id !== labelsFirst?.trajectory_id,
		upstreamSessionId("first message beta"),
		requestObject(different.body)?.sessionId,
	);

	// One provider session state, two requests: upstream keeps the ids for the
	// conversation, draws the session id at random (never from the text) and
	// advances the request counter. 0014 replaced exactly this with text derivation.
	const state = new Map<string, unknown>();
	const stateful1 = await streamModel(runtime, textA, [], state);
	const stateful2 = await streamModel(runtime, textA, [], state);
	const labelsS1 = labelsOf(stateful1.body);
	const labelsS2 = labelsOf(stateful2.body);
	rec.note("statefulSessionIds", {
		sessionId: requestObject(stateful1.body)?.sessionId,
		second: requestObject(stateful2.body)?.sessionId,
		derivedFromText: upstreamSessionId(textA),
	});
	rec.note("statefulLabels", [labelsS1, labelsS2]);
	rec.check(
		"stateful ids stay with the conversation",
		labelsS1?.trajectory_id !== undefined &&
			labelsS1.trajectory_id === labelsS2?.trajectory_id &&
			labelsS1.cascade_id === labelsS2?.cascade_id,
		"same trajectory_id + cascade_id",
		{ first: labelsS1, second: labelsS2 },
	);
	rec.check(
		"stateful sessionId is drawn, not derived from the text",
		requestObject(stateful1.body)?.sessionId !== upstreamSessionId(textA) &&
			/^-\d+$/.test(String(requestObject(stateful1.body)?.sessionId)),
		`signed random decimal ≠ ${upstreamSessionId(textA)}`,
		requestObject(stateful1.body)?.sessionId,
	);
	rec.check(
		"request counter advances 0 → 1",
		labelsS1?.request_id === `${labelsS1?.trajectory_id}-0` && labelsS2?.request_id === `${labelsS2?.trajectory_id}-1`,
		"<trajectory>-0 then <trajectory>-1",
		{ first: labelsS1?.request_id, second: labelsS2?.request_id },
	);

	const body = first.body;
	rec.note("envelopeTopLevelKeys", body === undefined ? undefined : Object.keys(body));
	rec.check(
		"envelope top-level keys are upstream's",
		body !== undefined && JSON.stringify(Object.keys(body)) === JSON.stringify(ENVELOPE_KEYS),
		ENVELOPE_KEYS,
		body === undefined ? undefined : Object.keys(body),
	);
	rec.check(
		"0054 stays with upstream: no requestType",
		body !== undefined && !("requestType" in body) && !("requestType" in (requestObject(body) ?? {})),
		"requestType absent",
		{
			topLevel: body !== undefined && "requestType" in body,
			inRequest: "requestType" in (requestObject(body) ?? {}),
		},
	);
	rec.check(
		"requestId follows agent/<agent>/<ts>/<trajectory>/<step>",
		/^agent\/[0-9a-f-]{36}\/\d+\/[0-9a-f-]{36}\/\d+$/.test(String(body?.requestId)),
		"agent/<uuid>/<epochMs>/<uuid>/<step>",
		body?.requestId,
	);
	rec.check(
		"labels are upstream's keys in upstream order",
		labelsFirst !== undefined &&
			Object.keys(labelsFirst).every(key => UPSTREAM_LABEL_KEYS.includes(key)) &&
			JSON.stringify(Object.keys(labelsFirst)) === JSON.stringify([...Object.keys(labelsFirst)].sort()),
		"upstream keys, alphabetical insertion",
		labelsFirst === undefined ? undefined : Object.keys(labelsFirst),
	);
	rec.check(
		"label invariants hold (cascade/root/trajectory/step)",
		labelsFirst !== undefined &&
			labelsFirst.cascade_id === labelsFirst.root_cascade_id &&
			body?.requestId === `agent/${labelsFirst.cascade_id}/${String(body?.requestId).split("/")[2]}/${labelsFirst.trajectory_id}/${String(body?.requestId).split("/")[4]}` &&
			labelsFirst.last_step_index === "0" &&
			labelsFirst.used_non_gemini_model === "true",
		"cascade == root, requestId segments match labels, last_step_index 0",
		labelsFirst,
	);
	return rec;
}

interface PartResult {
	part: string;
	title: string;
	runtime: { label: string; root: string; versions: LoadedRuntime["versions"] };
	sandbox: { home: string; command: string | undefined; networkProbe: unknown };
	status: "PASS" | "FAIL";
	exit: number;
	startedAt: string;
	seconds: number;
	checks: Check[];
	observed: Record<string, unknown>;
}

interface Report {
	generatedAt: string;
	note: string;
	notRun: { item: string; reason: string }[];
	runtimes: Record<string, string>;
	parts: Record<string, PartResult>;
}

/** Reachable-vs-not honesty: things this offline evidence deliberately does not do. */
const NOT_RUN = [
	{
		item: "OAuth token exchange for google-antigravity",
		reason: "would POST to oauth2.googleapis.com; the accepted login is stopped at the authorize step by design",
	},
	{
		item: "any real provider request",
		reason: "each part replaces the transport with a capturing fetch and runs in bwrap --unshare-net",
	},
	{
		item: "0054 wire-format observation on 18.18.6",
		reason: "the provider is paused there, so no request is built (that is the p3 control result)",
	},
];

async function main(): Promise<void> {
	const started = performance.now();
	const startedAt = new Date().toISOString();
	const part = cliValue("part");
	if (part === undefined) throw new Error("--part <p1|p2|p3|p4> is required; one part per sandbox");
	const home = assertPrivateHome();
	const pristineRoot = cliValue("pristine", "/var/tmp/omp-18200/m7/runtime") ?? "";
	const stableRoot = cliValue("stable", "/var/tmp/omp-18200/m0b/runtime") ?? "";
	const outPath = cliValue("out", join(HERE, "s-antigravity-evidence.json")) ?? join(HERE, "s-antigravity-evidence.json");
	const sandboxCommand = cliValue("sandbox-command");
	const familiesDir = cliValue("families", join(HERE, "..", "..", "..", "patches", ".18.20.0-families")) ?? "";

	const target = part === "p3" ? { root: stableRoot, label: "18.18.6" } : { root: pristineRoot, label: "18.20.0" };
	const runtime = await loadRuntime(target.root);

	let rec: Recorder;
	let title: string;
	if (part === "p1") {
		title = "18.20.0 google-antigravity request is built and reaches the captured transport";
		rec = await part1(runtime, home);
	} else if (part === "p2") {
		title = "18.20.0 new google-antigravity login shows the upstream loginWarning and needs \"yes\"";
		rec = await part2(runtime, home);
	} else if (part === "p3") {
		title = "18.18.6 control: the same request is refused as paused";
		rec = await part3(runtime, home);
	} else if (part === "p4") {
		title = "18.20.0 carries no 0014/0054 behaviour (upstream ids + upstream envelope)";
		rec = await part4(runtime, familiesDir);
	} else {
		throw new Error(`unknown part ${part}`);
	}

	const probe = rec.observed.networkProbe;
	const result: PartResult = {
		part,
		title,
		runtime: { label: target.label, root: runtime.root, versions: runtime.versions },
		sandbox: { home, command: sandboxCommand, networkProbe: probe },
		status: rec.checks.every(check => check.ok) ? "PASS" : "FAIL",
		exit: rec.checks.every(check => check.ok) ? 0 : 1,
		startedAt,
		seconds: Number(((performance.now() - started) / 1000).toFixed(1)),
		checks: rec.checks,
		observed: rec.observed,
	};

	const report: Report = (await readJson<Report>(outPath)) ?? {
		generatedAt: new Date().toISOString(),
		note: "Throwaway evidence for the 18.20.0 upgrade; not a registered gate. Each part ran in its own bwrap --unshare-net sandbox with a private HOME and a capturing transport.",
		notRun: NOT_RUN,
		runtimes: { pristine: pristineRoot, stable: stableRoot },
		parts: {},
	};
	report.notRun = NOT_RUN;
	report.parts[part] = result;
	report.runtimes[target.label] = target.root;
	await writeFile(outPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");

	for (const check of result.checks) console.log(`${check.ok ? "PASS" : "FAIL"} ${check.name} — ${check.actual}`);
	console.log(`${part} ${result.status} (${result.checks.filter(check => check.ok).length}/${result.checks.length} checks) -> ${outPath}`);
	process.exitCode = result.status === "PASS" ? 0 : 1;
}

await main();
