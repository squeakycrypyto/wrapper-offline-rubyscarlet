import { build } from "esbuild";
import { mkdirSync } from "fs";
import { join } from "path";

const root = process.cwd();
const output = join(root, "mobile/www/nodejs-project/main.js");
mkdirSync(join(root, "mobile/www/nodejs-project"), { recursive: true });

await build({
	entryPoints: [join(root, "src/main/mobile-main.ts")],
	outfile: output,
	bundle: true,
	platform: "node",
	target: "node18",
	format: "cjs",
	external: [
		"cordova-bridge",
		"@octanuary/httpz",
		"adm-zip",
		"file-type",
		"formidable",
		"mime-types",
		"serve-handler",
		"xmldoc"
	],
	loader: {
		".json": "json"
	},
	logLevel: "info"
});
