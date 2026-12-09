import { spawn } from "node:child_process";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const project = join(root, "mobile/www/nodejs-project");
const mockDir = join(project, "node_modules/cordova-bridge");
const dataDir = join(root, ".mobile-backend-test-data");

mkdirSync(mockDir, { recursive: true });
writeFileSync(join(mockDir, "package.json"), JSON.stringify({
	name: "cordova-bridge",
	version: "0.0.0-test",
	main: "index.js"
}));
writeFileSync(join(mockDir, "index.js"), `
const path = require("path");
exports.app = { datadir: () => process.env.WRAPPER_TEST_DATA_DIR };
exports.channel = { send: (message) => console.log("NODE_BRIDGE:" + JSON.stringify(message)) };
`);

const child = spawn(process.execPath, ["main.js"], {
	cwd: project,
	env: { ...process.env, WRAPPER_TEST_DATA_DIR: dataDir },
	stdio: ["ignore", "pipe", "pipe"]
});
let output = "";
child.stdout.on("data", chunk => output += chunk.toString());
child.stderr.on("data", chunk => output += chunk.toString());

async function waitFor(url, expectedStatus = 200) {
	const deadline = Date.now() + 30000;
	let lastError;
	while (Date.now() < deadline) {
		try {
			const response = await fetch(url);
			if (response.status === expectedStatus) return response;
			lastError = new Error(url + " returned HTTP " + response.status);
		} catch (error) {
			lastError = error;
		}
		await new Promise(resolve => setTimeout(resolve, 300));
	}
	throw lastError || new Error("Timed out waiting for " + url);
}

try {
	const health = await waitFor("http://127.0.0.1:4664/api/health");
	const healthJson = await health.json();
	if (healthJson.status !== "ok") throw new Error("Proxied API health check failed");

	const themesResponse = await waitFor("http://127.0.0.1:4664/api/theme/list");
	const themes = await themesResponse.json();
	if (!Array.isArray(themes) || themes.length === 0) throw new Error("Theme library did not load through the shared origin");

	const moviesResponse = await waitFor("http://127.0.0.1:4664/api/movie/list");
	const movies = await moviesResponse.json();
	if (!Array.isArray(movies.movies)) throw new Error("Movie library route did not return a movie list");

	const preflight = await fetch("http://127.0.0.1:4664/api/theme/list", {
		method: "OPTIONS",
		headers: {
			"Origin": "http://localhost",
			"Access-Control-Request-Method": "POST",
			"Access-Control-Request-Headers": "content-type"
		}
	});
	if (preflight.status !== 204) throw new Error("Local API preflight did not return 204");
	if (preflight.headers.get("access-control-allow-origin") !== "*") throw new Error("Local API preflight is missing CORS allow-origin");
	if (preflight.headers.get("access-control-allow-private-network") !== "true") throw new Error("Local API preflight is missing private-network permission");

	const font = await waitFor("http://127.0.0.1:4664/static/ad44370a650793d9/go/font/FontFileNotoSans.swf");
	const fontBytes = await font.arrayBuffer();
	if (fontBytes.byteLength < 1000) throw new Error("Bundled Noto Sans Flash font source is missing or incomplete");

	const swf = await waitFor("http://127.0.0.1:4664/animation/414827163ad4eb60/go_full.swf");
	if (Number(swf.headers.get("content-length") || 0) < 1000) {
		const bytes = await swf.arrayBuffer();
		if (bytes.byteLength < 1000) throw new Error("Studio SWF is missing or incomplete");
	}
	console.log("Mobile backend smoke test passed: shared-origin API proxy, CORS preflight, themes, movie library, local studio SWF, and Noto Sans font source.");
} catch (error) {
	console.error("Mobile backend smoke test failed:", error);
	console.error(output);
	process.exitCode = 1;
} finally {
	child.kill("SIGTERM");
	await new Promise(resolve => setTimeout(resolve, 500));
	rmSync(mockDir, { recursive: true, force: true });
	rmSync(dataDir, { recursive: true, force: true });
}
