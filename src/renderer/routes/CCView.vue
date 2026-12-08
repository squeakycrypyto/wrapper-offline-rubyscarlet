<style>
#full_page_container {
	display: flex;
	flex-direction: column;
	padding: 0;
	width: 100%;
	height: 100%;
}
</style>

<script setup lang="ts">
import CCObject from "../components/CCObject.vue";
import Navbar from "../components/Navbar.vue";
import { useRoute, useRouter } from "vue-router";
import { nextTick, onMounted, type Ref, ref, useTemplateRef } from "vue";
import { useSidebar } from "../composables/useSidebar";
import useTempStorage from "../composables/useTempStorage";
import CCThemeSelector from "../components/CCThemeSelector.vue";

type CCObjectType = InstanceType<typeof CCObject>;

const ccObject = useTemplateRef<CCObjectType>("cc-object");
const router = useRouter();
const sidebar = useSidebar();
const tempStorage = useTempStorage();

const showDlButton = ref(false);
const showObject = ref(false);
const showSelector = ref(false);

function ccEntered() {
	showDlButton.value = true;
}

function charDownload() {
	const xml = ccObject.value?.getXml();
	if (!xml) return;
	const elem = document.createElement("a");
	elem.href = "data:text/xml;charset=utf-8," + encodeURIComponent(xml);
	elem.download = "character.xml";
	elem.click();
	elem.remove();
}

function charSaved() {
	router.push({ name:"char_list" });
}

function themeSelector_themeClick(themeId:string, bsId:string) {
	showSelector.value = false;
	showObject.value = true;
	void nextTick(() => ccObject.value?.createCharacter(themeId, bsId));
}

sidebar.setRouteState({ slideMode: true });

const route = useRoute();
const themeId = route.params.themeId as string | void;
const bs = route.params.bs as string | void;
if (themeId) {
	showSelector.value = false;
	showObject.value = true;
} else {
	showSelector.value = true;
	showObject.value = false;
}

onMounted(async () => {
	if (themeId) {
		await nextTick();
		ccObject.value?.createCharacter(themeId, bs || "default");
	}
});
</script>

<template>
	<div id="full_page_container">
		<Navbar :supported="{ download:showDlButton, save:true }" state="cc" @download-click="charDownload"/>
		<div class="page_contents">
			<CCThemeSelector v-if="showSelector" cc-filter @theme-click="themeSelector_themeClick"/>
			<CCObject v-if="showObject" ref="cc-object" @cc-enter="ccEntered" @char-saved="charSaved"/>
		</div>
	</div>
</template>
