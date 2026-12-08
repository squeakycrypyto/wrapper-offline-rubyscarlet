import http from "http";
import httpz from "@octanuary/httpz";
import reqBody from "./middlewares/req.body";
import resLog from "./middlewares/res.log";
import routes from "./mobileRoutes";
import staticHandler from "./staticServer";

export async function startMobileBackend() {
	const api = new httpz.Server();
	api.add(reqBody);
	api.add(resLog);
	api.add(routes);
	const staticServer = http.createServer(staticHandler);
	const apiPort = Number(process.env.API_LISTEN_PORT || process.env.API_SERVER_PORT);

	await Promise.all([
		new Promise<void>((resolve, reject) => {
			api.listen(apiPort, resolve);
			api.on?.("error", reject);
		}),
		new Promise<void>((resolve, reject) => {
			staticServer.once("error", reject);
			staticServer.listen(Number(process.env.STATIC_SERVER_PORT), "127.0.0.1", resolve);
		})
	]);
}
