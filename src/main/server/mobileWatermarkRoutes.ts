import httpz from "@octanuary/httpz";
import Database from "../storage/database";
import Settings from "../storage/settings";
import WatermarkModel from "./models/watermark";
import MovieModel from "./models/movie";
import mime from "mime-types";

const group = new httpz.Group();
const API_SERVER = `${process.env.API_SERVER_HOST}:${process.env.API_SERVER_PORT}`;
const XML_HEADER = process.env.XML_HEADER;

group.route("GET", "/api/watermark/list", (_req, res) => {
	res.json(WatermarkModel.list().map(w => ({
		id: w.id,
		thumbnail: `${API_SERVER}/watermarks/${w.id}`
	})));
});

group.route("GET", "/api/watermark/get_default", (_req, res) => res.end(Settings.defaultWatermark || "none"));

group.route("POST", "/api/watermark/set_default", (req, res) => {
	const id = req.body.id || "none";
	if (id !== "none" && !WatermarkModel.exists(id)) return res.status(404).json({ msg: "Watermark does not exist" });
	Settings.defaultWatermark = id;
	res.end();
});

group.route("POST", "/goapi/getUserWatermarks/", (req, res) => {
	let id:string | undefined;
	if (req.body.movieId) {
		try { id = Database.get("movies", req.body.movieId).watermark; }
		catch { return res.status(404).end(); }
	} else {
		id = Settings.defaultWatermark === "none" ? undefined : Settings.defaultWatermark;
	}
	const list = WatermarkModel.list();
	res.setHeader("Content-Type", "application/xml");
	res.end(`${XML_HEADER}<watermarks>${list.map(w => `<watermark id="${w.id}" thumbnail="${API_SERVER}/watermarks/${w.id}"/>`).join("")}${id ? `<preview>${id}</preview>` : ""}</watermarks>`);
});

group.route("GET", /^\/watermarks\/([\S]*)$/, (req, res) => {
	const id = req.matches[1];
	if (!id) return res.status(400).end();
	try {
		const stream = WatermarkModel.load(id);
		res.setHeader("Content-Type", mime.lookup(id) || "application/octet-stream");
		stream.pipe(res);
	} catch { res.status(404).end(); }
});

group.route("POST", /\/goapi\/assignwatermark\/movie\/([\S]+)\/([\S]+)/, (req, res) => {
	const movieId = req.matches[1];
	const watermarkId = req.matches[2];
	if (watermarkId !== "none" && !WatermarkModel.exists(watermarkId)) return res.status(404).end("1Watermark does not exist");
	try { MovieModel.setWatermark(movieId, watermarkId === "none" ? undefined : watermarkId); res.end("0"); }
	catch { res.status(404).end("1Movie does not exist"); }
});

group.route("POST", "/goapi/getMovieInfo/", (req, res) => {
	try {
		const movie = Database.get("movies", req.body.movieId);
		const watermark = movie.watermark;
		res.setHeader("Content-Type", "application/xml");
		res.end(`${XML_HEADER}<watermarks>${watermark ? `<watermark>${watermark === "none" ? "" : API_SERVER + "/watermarks/" + watermark}</watermark>` : '<watermark style="octanuary"/>'}</watermarks>`);
	} catch { res.status(404).end("1Movie not found."); }
});

group.route("POST", "/api/watermark/save", (_req, res) => {
	res.status(501).json({ msg: "Creating image watermarks requires the desktop FFmpeg conversion service and is not available on Android yet." });
});

group.route("POST", "/api/watermark/delete", (req, res) => {
	const id = req.body.id;
	if (!id) return res.status(400).json({ msg: "Missing watermark id" });
	try {
		if (Settings.defaultWatermark === id) Settings.defaultWatermark = "none";
		WatermarkModel.delete(id);
		res.end();
	} catch { res.status(404).json({ msg: "Watermark does not exist" }); }
});

export default group;
