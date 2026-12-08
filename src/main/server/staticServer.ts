import AdmZip from "adm-zip";
import Directories from "../storage/directories";
import handler from "serve-handler";
import { IncomingMessage, ServerResponse, request as httpRequest } from "http";
import { join } from "path";
import { readFileSync } from "fs";

interface CCCharObject {
	id: number,
	name: string,
	category: string
};

const STATIC_SERVER_HOST = process.env.STATIC_SERVER_HOST as string;
const STATIC_SERVER_PORT = process.env.STATIC_SERVER_PORT as string;
const THEME_ZIP_PATTERN = /^\/store\/[\da-zA-Z]+\/([\S]+)\/\1.zip$/;
const THEME_XML_PATTERN = /^\/store\/[\da-zA-Z]+\/([\S]+)\/theme.xml$/;
const API_LISTEN_PORT = Number(process.env.API_LISTEN_PORT || "4343");

export const charThumb = (id:number) => `${STATIC_SERVER_HOST}:${STATIC_SERVER_PORT}/thumbnails/${id}.png`;
const ccCharObject2Xml = (char:CCCharObject, themeId:string) =>
	`<char id="${char.id}" name="${char.name || "Untitled"}" cc_theme_id="${themeId}" thumbnail_url="${charThumb(char.id)}" copyable="Y">
		<tags>${themeId},_free,_cat:${char.category || "Stock characters"}</tags>
	</char>`;

/**
 * handles requests for studio theme zips
 * @param themeId theme id
 * @param returnZip should return the raw xml or a zip containing it
 * @param res server response object
 */
async function handleStudioTheme(
	themeId: string,
	returnZip: boolean,
	res: ServerResponse
) {
	const filepath = join(Directories.store, themeId, "theme.xml");
	const themeXml = fixThemeXml(themeId, readFileSync(filepath));
	if (returnZip) {
		const zip = new AdmZip();
		zip.addFile("theme.xml", themeXml);
		res.end(await zip.toBufferPromise());
	} else {
		res.end(themeXml);
	}
}

/**
 * adds stock characters to studio themes with corresponding cc themes
 * @param themeId theme id
 * @param themeXml theme xml
 */
function fixThemeXml(themeId:string, themeXml:Buffer): Buffer {
	const ccThemeIdStart = themeXml.indexOf("cc_theme_id=\"") + 13;
	if (ccThemeIdStart == 12) {
		return themeXml;
	}
	const ccThemeIdEnd = themeXml.indexOf("\"", ccThemeIdStart);
	const ccThemeId = themeXml.subarray(ccThemeIdStart, ccThemeIdEnd).toString();

	const stockChars = readStockCCChars(themeId);
	const charBlock = Buffer.from(
		stockChars.map(c => ccCharObject2Xml(c, themeId)).join("")
	);
	const endInd = themeXml.indexOf("</theme>");
	return Buffer.concat([
		themeXml.subarray(0, endInd),
		charBlock,
		Buffer.from("</theme>")
	]);
}

/**
 * returns an array of stock cc char objects
 * @param themeId character theme
 */
export function readStockCCChars(): Record<string, CCCharObject[]>
export function readStockCCChars(themeId:string): CCCharObject[]
export function readStockCCChars(themeId?:string): Record<string, CCCharObject[]> | CCCharObject[] {
	const filepath = join(Directories.static, "characters/index.json");
	const contents = readFileSync(filepath, { encoding: "utf-8" });
	if (themeId && contents.indexOf(themeId) == -1) return [];
	const stockChars = JSON.parse(contents);
	return themeId ? stockChars[themeId] : stockChars;
}

function isApiPath(pathname:string) {
	return /^\/(api|api_v2|goapi)(\/|$)/.test(pathname)
		|| /^\/(assets|watermarks|thumbnails)(\/|$)/.test(pathname);
}

/**
 * Keep Flash content, Ruffle, API calls, thumbnails and static assets on
 * one local origin. The API listener remains private on 4343; requests to
 * API paths on the static origin are transparently proxied to it.
 */
function proxyApiRequest(req:IncomingMessage, res:ServerResponse) {
	const headers = { ...req.headers };
	delete headers.host;
	delete headers.origin;
	const upstream = httpRequest({
		hostname: "127.0.0.1",
		port: API_LISTEN_PORT,
		path: req.url,
		method: req.method,
		headers
	}, (upstreamRes) => {
		for (const [name, value] of Object.entries(upstreamRes.headers)) {
			if (typeof value !== "undefined") res.setHeader(name, value);
		}
		res.setHeader("Access-Control-Allow-Origin", "*");
		res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
		res.setHeader("Access-Control-Allow-Headers", "*");
		res.setHeader("Access-Control-Allow-Private-Network", "true");
		res.writeHead(upstreamRes.statusCode || 502);
		upstreamRes.pipe(res);
	});
	upstream.on("error", (error) => {
		console.error("Android local API proxy error:", error);
		if (!res.headersSent) res.writeHead(502, { "Content-Type": "text/plain" });
		res.end("Local Wrapper API is unavailable");
	});
	req.pipe(upstream);
}

export default async function staticServer(
	req: IncomingMessage,
	res: ServerResponse
) {
	res.setHeader("Access-Control-Allow-Origin", "*");
	res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
	res.setHeader("Access-Control-Allow-Headers", "*");
	res.setHeader("Access-Control-Allow-Private-Network", "true");
	res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
	res.setHeader("Cache-Control", "no-store");

	if (req.method === "OPTIONS") {
		res.writeHead(204).end();
		return;
	}

	const requestUrl = new URL(req.url || "/", "http://127.0.0.1");
	if (isApiPath(requestUrl.pathname)) {
		proxyApiRequest(req, res);
		return;
	}

	const themeXmlMatch = requestUrl.pathname.match(THEME_XML_PATTERN);
	if (themeXmlMatch) return handleStudioTheme(themeXmlMatch[1], false, res);
	const themeZipMatch = requestUrl.pathname.match(THEME_ZIP_PATTERN);
	if (themeZipMatch) return handleStudioTheme(themeZipMatch[1], true, res);

	await handler(req, res, { public: Directories.static });
};
