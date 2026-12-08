import formidable from "formidable";
import type { Request, Response } from "@octanuary/httpz";

/**
 * request body parser and CORS headers for the Android WebView's local API.
 */
export default async function reqBody(
	req:Request,
	res:Response,
	next:() => Promise<void>
) {
	req.body = {};
	if (req.method == "POST") {
		await new Promise((resolve) =>
			new formidable.IncomingForm().parse(req, (e, fields, files) => {
				req.body = fields;
				req.files = files;
				resolve(null);
			})
		);
	}
	res.setHeader("Access-Control-Allow-Origin", "*");
	res.setHeader("Access-Control-Allow-Methods", "GET, HEAD, POST, OPTIONS");
	res.setHeader("Access-Control-Allow-Headers", "*");
	res.setHeader("Access-Control-Allow-Private-Network", "true");
	await next();
};
