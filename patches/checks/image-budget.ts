// 0044: an unknown Responses gateway inherits the wire-api family image budget
// (200 images) instead of falling to the unknown-host floor of 5.
const NM = process.argv[2];
if (!NM) {
	console.log("FAIL image-budget: missing node_modules directory argument");
	process.exit(1);
}
try {
	// Runtime-selected root: the check must exercise the tree it is handed.
	const { buildModel } = await import(`${NM}/@oh-my-pi/pi-catalog/src/build.ts`);
	const { providerImageBudget } = await import(`${NM}/@oh-my-pi/snapcompact/src/snapcompact.ts`);
	const make = (provider: string, api: string) =>
		buildModel({
			id: "image-budget-fixture",
			name: "image-budget-fixture",
			provider,
			api,
			baseUrl: "https://gateway.invalid/v1",
			input: ["text", "image"],
			reasoning: false,
			contextWindow: 1_000_000,
			maxTokens: 1024,
			cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
		} as never);
	const viaResponses = providerImageBudget(make("pixel", "openai-responses"));
	if (viaResponses !== 200) throw new Error(`unknown Responses gateway budget is ${viaResponses}, expected 200`);
	const viaUnknownWire = providerImageBudget(make("pixel", "cursor-agent"));
	if (viaUnknownWire !== 5) throw new Error(`unknown wire budget is ${viaUnknownWire}, expected floor 5`);
	console.log("PASS image-budget");
} catch (error) {
	console.log(`FAIL image-budget: ${(error as Error).message}`);
	process.exit(1);
}
