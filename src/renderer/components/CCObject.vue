<style>
#cc_object[data*="cc.swf"] {
	display: block;
	margin: auto;
	width: 100%;
	max-width: calc(182px * 7);
	min-height: 0;
	flex: 1 1 auto;
	height: calc(100% - 52px);
}
.cc_hotbar {
	background: hsl(252deg 16% 94%);
	border-bottom: 1px solid hsl(240 12% 76% / 1);
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 8px;
	padding: 5px max(8px, calc((100% - (182px * 7)) / 2));
	min-height: 52px;
	height: 52px;
	box-sizing: border-box;
}

html.dark .cc_hotbar {
	background: hsl(250 9% 16% / 1);
	border-color: hsl(250 9% 24% / 1);
}

.cc_container {
	height: 100%;
	width: 100%;
	min-height: 0;
	display: flex;
	flex-direction: column;
}

.cc_hotbar>div {
	display: flex;
	align-items: center;
	gap: 4px;
	min-width: 0;
}

.cc_hotbar>div:first-of-type {
	flex: 1;
}

.cc_hotbar>div:last-of-type {
	flex: 1;
	justify-content: flex-end;
}

.cc_hotbar .nav_btn {
	border: 1px solid #0000;
	color: hsl(211 4% 32% / 1);
	border-radius: 7px;
	transition: 0.2s var(--button-anim);
	font-size: 16px;
	margin: 0 2px;
	padding: 0 10px;
	min-width: 40px;
	min-height: 40px;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	box-sizing: border-box;
	user-select: none;
	-webkit-user-select: none;
	touch-action: manipulation;
}
.cc_hotbar .nav_btn i {
	transform: translateY(1px);
}
.cc_hotbar .nav_btn:hover {
	background: hsl(338deg 37% 83%);
	border-color: hsl(344deg 57% 58% / 45%);
	color: hsl(344deg 15% 30% / 1);
	transition: none;
	cursor: pointer;
}
.cc_hotbar .import_btn {
	background: hsl(213deg 92% 56%);
	border: 0;
	border-radius: 7px;
	color: white;
	font-weight: 700;
	padding: 0 14px;
	min-height: 40px;
	white-space: nowrap;
}
.cc_hotbar .import_btn:hover {
	background: hsl(213deg 92% 46%);
	color: white;
}
.cc_hotbar .import_btn input {
	display: none;
}
.cc_hotbar .tool_label {
	font-size: 12px;
	opacity: .72;
	white-space: nowrap;
	padding: 0 4px;
}

@media (pointer: coarse), (max-width: 800px) {
	.cc_hotbar {
		min-height: 60px;
		height: 60px;
		padding: 5px 8px;
		gap: 5px;
	}
	#cc_object[data*="cc.swf"] {
		height: calc(100% - 60px);
	}
	.cc_hotbar>div {
		gap: 2px;
	}
	.cc_hotbar .nav_btn,
	.cc_hotbar .import_btn {
		min-width: 44px;
		min-height: 46px;
		padding: 0 11px;
		margin: 0;
		font-size: 18px;
	}
	.cc_hotbar .tool_label {
		display: none;
	}
}

@media (max-width: 520px) {
	.cc_hotbar { justify-content: space-between; padding: 4px 6px; gap: 4px; }
	.cc_hotbar>div:first-of-type { flex: 0 0 auto; }
	.cc_hotbar>div:nth-of-type(2) { flex: 1; justify-content: center; }
	.cc_hotbar>div:last-of-type { flex: 1; justify-content: flex-end; }
	.cc_hotbar .nav_btn, .cc_hotbar .import_btn {
		min-width: 40px; min-height: 44px; padding: 0 8px; font-size: 16px;
	}
}
@media (max-width: 900px) {
	#cc_object[data*="cc.swf"] { width: 100%; max-width: none; flex: 1 1 auto; min-height: 0; height: auto; }
	.cc_container { width: 100%; min-width: 0; }
}
@media (max-height: 520px) and (orientation: landscape) {
	.cc_hotbar { min-height: 48px; height: 48px; }
	#cc_object[data*="cc.swf"] { height: calc(100% - 48px); }
	.cc_hotbar .nav_btn, .cc_hotbar .import_btn { min-height: 40px; }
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
} from "../utils/AppInit";
import extractCharThemeId from "../utils/extractCharThemeId";
import { onMounted, onUnmounted, ref, useTemplateRef } from "vue";
import ColorPicker from "./controls/ColorPicker.vue";
import { HSVtoRGB, RGBtoHex } from "../utils/colorUtil";
import Dropdown from "./controls/DropdownMenu.vue";
import DropdownItem from "./controls/DropdownItem.vue";

const emit = defineEmits<{
	/** emitted when the object switches to the cc */
	ccEnter: [],
	charSaved: [string],
}>();
const props = defineProps<{
	strictThemeUpload?: boolean
}>();

const ccContainer = useTemplateRef("cc-container");
const ccObject = useTemplateRef("cc-object");
const showObject = ref(false);
let swfUrl:string;
let params:Params = {
	flashvars: {
		appCode: "go",
		ctc: "go",
		isEmbed: "1",
		isLogin: "Y",
		m_mode: "school",
		page: "",
		siteId: "go",
		tlang: "en_US",
		ut: "60",
		apiserver: apiServer + "/",
		storePath: staticServer + staticPaths.storeUrl + "/<store>",
		clientThemePath: staticServer + staticPaths.clientUrl + "/<client_theme>"
	},
	allowScriptAccess: "always",
	movie: "",
	wmode: "transparent"
};

onMounted(() => {
	/**
	 * character is saved, wait on parent to either begin new cc session or exit
	 * @param id new character id
	 */
	//@ts-expect-error
	window.characterSaved = function characterSaved(id:string) {
		reset();
		setTimeout(() => {
			emit("charSaved", id);
		}, 55);
	};
});
onUnmounted(() => {
	//@ts-ignore
	delete window.characterSaved;
});

/**
 * called when a file is dropped into the cc or selected from the file picker
 */
function importCharacterFile(file?:File) {
	if (!file) return;
	const reader = new FileReader();
	reader.onload = () => {
		const xml = (reader.result || "").toString();
		if (!xml.trim()) return;
		const themeId = extractCharThemeId(xml);
		if (props.strictThemeUpload && themeId != params.flashvars.themeId) return;
		reset();
		setTimeout(() => uploadCharacter(themeId, xml), 55);
	};
	reader.onerror = () => console.error("Could not read character XML:", reader.error);
	reader.readAsText(file);
}

function fileSelected(e:Event) {
	const input = e.target as HTMLInputElement;
	importCharacterFile(input.files?.[0]);
	input.value = "";
}

/**
 * called when a file is dropped into the cc
 * @param e drag event
 */
function fileDropped(e:DragEvent) {
	importCharacterFile(e.dataTransfer?.files?.[0]);
}

/**
 * returns current character xml
 */
function getXml(): string {
	//@ts-ignore
	return swfUrl?.endsWith("cc.swf") ? ccObject.value.getXml() : "";
}

/**
 * shows the character creator
 */
function displayBrowser(themeId:string) {
	params.flashvars.themeId = themeId;
	displayCreator();
}

function displayCreator() {
	emit("ccEnter");
	swfUrl = swfUrlBase + "/cc.swf";
	params.movie = swfUrl;
	showObject.value = true;
}

/**
 * displays the character creator, new character
 * @param themeId cc theme id
 * @param bs bodyshape id
 */
function createCharacter(themeId:string, bs:string) {
	params.flashvars.themeId = themeId;
	params.flashvars.bs = bs;
	displayCreator();
}

/**
 * displays the character creator, copy character
 * @param themeId cc theme id
 * @param assetId character id
 */
function copyCharacter(themeId:string, assetId:string) {
	params.flashvars.themeId = themeId;
	params.flashvars.original_asset_id = assetId;
	displayCreator();
}

/**
 * displays the character creator, uses existing xml
 * @param themeId character theme
 * @param xmlData character xml
 */
function uploadCharacter(themeId:string, xmlData:string) {
	params.flashvars.themeId = themeId;
	params.flashvars.xml_data = xmlData;
	displayCreator();
}

/**
 * clears all flashvars and hides the cc <object>
 */
function reset() {
	delete params.flashvars.bs;
	delete params.flashvars.themeId;
	delete params.flashvars.original_asset_id;
	delete params.flashvars.xml_data;
	delete params.movie;
	showObject.value = false;
	swfUrl = "";
}

function cmdBtn_click(option:string) {
	switch (option) {
		case "undo":
			//@ts-ignore
			ccObject.value.undo();
			break;
		case "redo":
			//@ts-ignore
			ccObject.value.redo();
			break;
		case "flip":
			//@ts-ignore
			ccObject.value.previewFlip();
			break;
	}
}

function bgColor_input(value:[number, number, number]) {
	if (!ccContainer.value) {
		return;
	}
	const hex = RGBtoHex(HSVtoRGB(value));
	ccContainer.value.style.backgroundColor = "#" + hex;
}

onMounted(() => {
	//@ts-ignore
	window.ccLoaded = function () {
		// TODO SHOW HOTBAR CONTENTS
	};
	//@ts-ignore
	window.getDarkMode = function () {
		return document.documentElement.classList.contains("dark");
	};
});

defineExpose({
	displayBrowser,
	createCharacter,
	copyCharacter,
	getXml,
	uploadCharacter,
	reset
});
</script>

<template>
	<div class="cc_container" ref="cc-container">
		<div class="cc_hotbar">
			<div>
				<label class="nav_btn import_btn" title="Import a character XML file">
					<span>Import</span>
					<input type="file" accept=".xml,text/xml,application/xml" @change="fileSelected"/>
				</label>
			</div>
			<div>
				<div class="nav_btn" role="button" tabindex="0" aria-label="Undo" v-tooltip="'Undo'" @click="cmdBtn_click('undo')"><i class="ico undo"></i></div>
				<div class="nav_btn" role="button" tabindex="0" aria-label="Redo" v-tooltip="'Redo'" @click="cmdBtn_click('redo')"><i class="ico redo"></i></div>
				<Dropdown>
					<template #toggle>
						<div class="nav_btn" role="button" aria-label="More character tools" title="More character tools"><i class="ico redo"></i></div>
					</template>
					<DropdownItem to="/characters/create" class="dropdown_item">Reset character</DropdownItem>
					<DropdownItem to="/characters/create" class="dropdown_item">Randomize character</DropdownItem>
					<DropdownItem to="/characters/create" class="dropdown_item">Scaling tool</DropdownItem>
					<DropdownItem to="/characters/create" class="dropdown_item">Switch body shape</DropdownItem>
				</Dropdown>
			</div>
			<div>
				<div class="nav_btn" role="button" tabindex="0" aria-label="Fit preview" v-tooltip="'Fit preview'" @click="cmdBtn_click('fit')"><i class="ico arr_in"></i></div>
				<div class="nav_btn" role="button" tabindex="0" aria-label="Flip preview" v-tooltip="'Flip preview'" @click="cmdBtn_click('flip')"><i class="ico squarrows"></i></div>
				<ColorPicker tooltip="Background color" @input="bgColor_input"/>
			</div>
		</div>
		<object v-if="showObject"
			id="cc_object"
			:data="swfUrl"
			type="application/x-shockwave-flash"
			ref="cc-object"
			@dragover.prevent.stop=""
			@drop.prevent.stop="fileDropped">
			<param v-for="[name, param] of Object.entries(params)" :name="name" :value="toAttrString(param)"/>
		</object>
	</div>
</template>
