import httpz from "@octanuary/httpz";
const group = new httpz.Group();
const XML_HEADER = process.env.XML_HEADER;

group.route("POST", "/goapi/getTextToSpeechVoices/", (_req, res) => {
	res.setHeader("Content-Type", "text/xml; charset=UTF-8");
	res.end(`${XML_HEADER}<voices></voices>`);
});

group.route("POST", "/goapi/convertTextToSoundAsset/", (_req, res) => {
	res.setHeader("Content-Type", "text/xml; charset=UTF-8");
	res.end("1<error><code>ERR_ASSET_404</code><message>Text-to-speech is not enabled in this Android build.</message><text></text></error>");
});

group.route("POST", "/api/tts/voiceforge/sign_in", (_req, res) => res.status(501).json({ msg: "VoiceForge sign-in is not supported in the Android build yet." }));
group.route("GET", "/api/tts/voiceforge/status", (_req, res) => res.json({ status: "no_account" }));

export default group;
