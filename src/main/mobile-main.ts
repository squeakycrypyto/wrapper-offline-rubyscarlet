import path from "path";

const bridge = require("cordova-bridge");
const mobileData = bridge.app.datadir();

Object.assign(process.env, {
	XML_HEADER: '<?xml version="1.0" encoding="utf-8"?>',
	// The public API and static assets share one browser origin. The static
	// server proxies API routes to the private API listener below.
	API_SERVER_HOST: "http://127.0.0.1",
	API_SERVER_PORT: "4664",
	API_LISTEN_PORT: "4343",
	STATIC_SERVER_HOST: "http://127.0.0.1",
	STATIC_SERVER_PORT: "4664",
	SWF_URL: "/animation/414827163ad4eb60",
	STORE_URL: "/store/3a981f5cb2739137",
	CLIENT_URL: "/static/ad44370a650793d9",
	CHAR_BASE_URL: "/characters",
	THUMB_BASE_URL: "/thumbnails",
	ASSET_FOLDER: "_ASSETS",
	CACHE_FOLDER: "_CACHE",
	EXPORT_FOLDER: "_EXPORTS",
	LOG_FOLDER: "_LOGS",
	SAVED_FOLDER: "_SAVED",
	WRAPPER_VER: "2.2.0",
	WRAPPER_MOBILE_DATA: mobileData,
	WRAPPER_MOBILE_STATIC: path.join(__dirname, "resources", "static")
});

const { startMobileBackend } = require("./server/mobileBackend");
startMobileBackend()
	.then(() => bridge.channel.send({ type: "READY" }))
	.catch((error:any) => {
		console.error("Wrapper Android backend failed to start:", error);
		bridge.channel.send({ type: "ERROR", message: String(error) });
	});
