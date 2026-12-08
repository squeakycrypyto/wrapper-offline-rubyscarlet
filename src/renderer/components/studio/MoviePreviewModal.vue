<style lang="css">
.preview_popup_container {
	background: #0000;
	backdrop-filter: none;
}
#player_object {
	display: block;
	margin: auto;
	width: 640px;
	height: 360px;
}
</style>

<script setup lang="ts">
import {
	apiServer,
	Params,
	staticPaths,
	staticServer,
	swfUrlBase,
	toAttrString
} from "../../utils/AppInit";
import Button from "../controls/Button.vue";
import { onMounted, onUnmounted, ref } from "vue";
import Popup from "../Popup.vue";

const emit = defineEmits<{
	saveVideo: [],
	userClose: [],
}>();
const { show = true } = defineProps<{
	show?: boolean
}>();

let globalXml = "";
let params:Params = {
	flashvars: {
		isEmbed: "1",
		tlang: "en_US",
		isInitFromExternal: "1",
		startFrame: "0",
		autostart: "1",
		isPreview: "1",
		apiserver: apiServer + "/",
		storePath: staticServer + staticPaths.storeUrl + "/<store>",
		clientThemePath: staticServer + staticPaths.clientUrl + "/<client_theme>"
	},
	allowScriptAccess: "always",
	movie: ""
};
const showObject = ref(false);
const isRecording = ref(false);
let recorder:MediaRecorder | undefined;
let recordingChunks:BlobPart[] = [];
const swfUrl = swfUrlBase + "/player.swf";

/**
 * initializes the player object
 * @param movieXml movie xml
 * @param startFrame frame to start from
 */
function displayPlayer(movieXml:string, startFrame:number) {
	globalXml = movieXml;
	params.movie = swfUrl;
	params.flashvars.startFrame = startFrame.toString();
	showObject.value = true;
}

function exitButton_click() {
	stopDirectExport();
	showObject.value = false;
	emit("userClose");
}

function startDirectExport() {
	const host = document.getElementById("player_object") as HTMLElement | null;
	const canvas = host?.shadowRoot?.querySelector("canvas") as HTMLCanvasElement | null
		|| host?.querySelector("canvas") as HTMLCanvasElement | null;
	if (!canvas || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
		alert("Direct video export is not available in this Ruffle runtime. Try updating the app or use the animation project download.");
		return;
	}
	const stream = canvas.captureStream(30);
	const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
		? "video/webm;codecs=vp9"
		: "video/webm";
	recordingChunks = [];
	try {
		recorder = new MediaRecorder(stream, { mimeType });
		recorder.ondataavailable = (event) => {
			if (event.data.size) recordingChunks.push(event.data);
		};
		recorder.onstop = () => {
			const blob = new Blob(recordingChunks, { type: "video/webm" });
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = "wrapper-animation.webm";
			link.click();
			setTimeout(() => URL.revokeObjectURL(url), 30000);
			stream.getTracks().forEach(track => track.stop());
			recordingChunks = [];
			isRecording.value = false;
		};
		recorder.start(1000);
		isRecording.value = true;
	} catch (error) {
		stream.getTracks().forEach(track => track.stop());
		alert("Could not start video export: " + String(error));
	}
}

function stopDirectExport() {
	if (recorder && recorder.state !== "inactive") recorder.stop();
}

function saveButton_click() {
	exitButton_click();
	emit("saveVideo");
}

/**
 * called on keypress, checks for escape
 * emits close event
 * @param e keyboard event
 */
function escPress(e:KeyboardEvent) {
	if (e.key != "Escape") {
		return;
	}
	emit("userClose");
}

onMounted(() => {
	document.addEventListener("keydown", escPress);
	//@ts-ignore
	window.retrievePreviewPlayerData = function () {
		const movieXml = globalXml.slice();
		globalXml = "";
		return movieXml;
	}
});
onUnmounted(() => {
	document.removeEventListener("keydown", escPress);
	stopDirectExport();
	//@ts-ignore
	delete window.retrievePreviewPlayerData;
});

defineExpose({ displayPlayer });

</script>

<template>
	<div class="preview_modal">
		<Popup class="preview_popup_container" :show="show">
			<template #small-heading>Editing a video</template>
			<template #large-heading>Video preview</template>
	
			<object v-if="showObject" id="player_object" :data="swfUrl" type="application/x-shockwave-flash" width="640" height="360">
				<param v-for="[name, param] of Object.entries(params)" :name="name" :value="toAttrString(param)"/>
			</object>
	
			<template #foot>
				<Button v-if="!isRecording" @click="startDirectExport">Export WebM (silent)</Button>
				<Button v-else primary @click="stopDirectExport">Stop &amp; save video</Button>
				<Button @click="exitButton_click">Exit preview</Button>
				<Button primary @click="saveButton_click">Save</Button>
			</template>
		</Popup>
	</div>
</template>
