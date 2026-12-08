import AssetModel, { type Asset } from "./models/asset";
import Database from "../storage/database";
import fs from "fs";
import path from "path";
import httpz from "@octanuary/httpz";
import { fromFile } from "file-type";
import mime from "mime-types";

const group = new httpz.Group();
const API_SERVER = `${process.env.API_SERVER_HOST}:${process.env.API_SERVER_PORT}`;

group.route("GET", "/api/asset/list", (_req, res) => {
	res.json(AssetModel.list({ type: ["bg", "prop", "sound"] as any }, false));
});

group.route("POST", "/api_v2/assets/imported", (req, res) => {
	if (!req.body.data?.type) return res.status(400).json({ msg: "Expected data.type" });
	const filters:Partial<Asset> = { type: req.body.data.type };
	if (req.body.data.subtype) (filters as any).subtype = req.body.data.subtype;
	res.json({ status: "ok", data: { xml: AssetModel.list(filters, true) } });
});

group.route("POST", "/goapi/getUserAssetsXml/", (req, res) => {
	if (req.body.type !== "char") { res.status(307).setHeader("Location", "/api_v2/assets/imported"); return res.end(); }
	if (!req.body.themeId) return res.status(400).end("1<error><code>malformed</code><message/></error>");
	const theme = ({ custom: "family", action: "cc2", animal: "cc2", space: "cc2", vietnam: "cc2" } as Record<string,string>)[req.body.themeId] || req.body.themeId;
	const filters:Partial<Asset> = { type: "char", theme } as any;
	if (req.body.assetId && req.body.assetId !== "null") filters.id = req.body.assetId;
	res.setHeader("Content-Type", "application/xml");
	res.end(AssetModel.list(filters, true));
});

group.route("*", /^\/(assets|goapi\/getAsset)\/([\S]*)$/, (req, res, next) => {
	const id = req.method === "GET" ? req.matches[2] : req.body.assetId;
	if (!id) return res.status(400).end();
	try {
		const stream = AssetModel.load(id, false);
		res.setHeader("Content-Type", mime.lookup(id) || "application/octet-stream");
		stream.pipe(res);
	} catch (e) {
		if (e instanceof RangeError) return res.status(404).end();
		res.status(500).end();
	}
});

group.route("POST", "/api_v2/asset/get", (req, res) => {
	const id = req.body.data?.id ?? req.body.data?.starter_id;
	if (!id) return res.status(404).json({ status: "error" });
	try {
		res.json({ status: "ok", data: { ...AssetModel.properties(id), share: { type: "none" }, published: "" } });
	} catch {
		res.status(404).json({ status: "error" });
	}
});

group.route("POST", "/api_v2/asset/update/", (req, res) => {
	const id = req.body.data?.id ?? req.body.data?.starter_id;
	const title = req.body.data?.title;
	if (!id || typeof title === "undefined") return res.status(400).json({ status: "error" });
	try {
		AssetModel.updateProperties(id, { name: title, tags: req.body.data?.tags });
		res.json({ status: "ok" });
	} catch {
		res.status(404).json({ status: "error" });
	}
});

group.route("POST", "/api_v2/asset/delete/", (req, res) => {
	const id = req.body.data?.id;
	if (!id) return res.status(400).json({ status: "error" });
	try { AssetModel.delete(id); res.json({ status: "ok" }); }
	catch { res.status(404).json({ status: "error" }); }
});

group.route("POST", "/api/asset/upload", async (req, res) => {
	const file = req.files?.import;
	const type = req.body.type;
	const subtype = req.body.subtype;
	if (!file || !type || !subtype) return res.status(400).json({ msg: "Missing required parameters" });
	try {
		const detected = await fromFile(file.filepath);
		const ext = detected?.ext || path.extname(file.originalFilename || "").slice(1).toLowerCase();
		if (!ext) return res.status(400).json({ msg: "Unknown file type" });
		const info:any = {
			type,
			subtype,
			name: path.parse(file.originalFilename || "Untitled").name
		};
		if (type === "sound") info.duration = 0;
		if (type === "prop" && subtype === "video") { info.width = 0; info.height = 0; }
		const id = await AssetModel.save(file.filepath, ext, info);
		try { fs.unlinkSync(file.filepath); } catch {}
		res.json({ id, mobileNote: "Uploaded without desktop FFmpeg conversion; original media format was kept." });
	} catch (e) {
		res.status(500).json({ msg: String(e) });
	}
});

group.route("POST", "/goapi/getAssetTags", (_req, res) => res.json([]));
group.route("POST", "/goapi/getLatestAssetId", (_req, res) => res.end("0"));

export default group;
