import httpz from "@octanuary/httpz";
import assets from "./mobileAssetRoutes";
import chars from "./routes/char";
import movies from "./routes/movie";
import themes from "./routes/theme";
import settings from "./routes/settings";
import waveforms from "./routes/waveform";
import watermarks from "./mobileWatermarkRoutes";
import tts from "./mobileTtsRoutes";

const group = new httpz.Group();
group.add(assets);
group.add(chars);
group.add(movies);
group.add(themes);
group.add(settings);
group.add(waveforms);
group.add(watermarks);
group.add(tts);

group.route("GET", "/api/health", (_req, res) => res.json({ status: "ok", platform: "android" }));
group.route("OPTIONS", "*", (_req, res) => {
	res.writeHead(200, {
		"access-control-allow-headers": "*",
		"access-control-allow-methods": "GET, POST, OPTIONS",
		"access-control-allow-origin": "*"
	}).end();
});

export default group;
