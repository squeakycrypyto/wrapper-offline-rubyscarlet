<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute } from "vue-router";
import ThemeSelector from "../components/ThemeSelector.vue";
import { apiServer, staticPaths, staticServer, swfUrlBase, toAttrString, type Params } from "../utils/AppInit";

const route = useRoute();
const themeId = ref((route.query.themeId as string) || (route.params.themeId as string) || (route.params.movieId ? "MovieLibrary" : ""));
const showSelector = ref(!themeId.value);
const swfUrl = computed(() => swfUrlBase + "/go_full.swf");
const params = computed<Params>(() => {
	const flashvars:Record<string,string> = {
		appCode: "go",
		ctc: "go",
		isEmbed: "1",
		isLogin: "Y",
		isWide: "1",
		m_mode: "school",
		page: "",
		siteId: "go",
		tlang: "en_US",
		ut: "60",
		apiserver: apiServer + "/",
		storePath: staticServer + staticPaths.storeUrl + "/<store>",
		clientThemePath: staticServer + staticPaths.clientUrl + "/<client_theme>",
		tray: themeId.value,
		tutorial: "0"
	};
	const movieId = route.params.movieId as string | undefined;
	if (movieId) flashvars.movieId = movieId;
	return {
		flashvars,
		allowScriptAccess: "always",
		allowFullScreen: "true",
		movie: swfUrl.value
	};
});

function themeSelected(theme: { id:string }) {
	themeId.value = theme.id;
	showSelector.value = false;
}
</script>

<template>
	<div id="full_page_container" class="ruffle-studio-screen">
		<ThemeSelector v-if="showSelector" heading-for="Create a video" @theme-clicked="themeSelected" />
		<object v-else id="ruffle-studio-object" :data="swfUrl" type="application/x-shockwave-flash">
			<param v-for="[name, value] of Object.entries(params)" :key="name" :name="name" :value="toAttrString(value)" />
		</object>
	</div>
</template>

<style scoped>
#full_page_container{padding:0;width:100%;height:100%;overflow:hidden}
.ruffle-studio-screen{position:relative;background:#17131f}
#ruffle-studio-object{display:block;width:100%;height:100%;border:0}
</style>
