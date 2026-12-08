<script setup lang="ts">
import { ref } from "vue";
import { useRoute } from "vue-router";
import ThemeSelector from "../components/ThemeSelector.vue";
import Html5Studio from "../components/studio/Html5Studio.vue";

const route = useRoute();
const themeId = ref((route.query.themeId as string) || (route.params.movieId ? "MovieLibrary" : ""));
const showSelector = ref(!themeId.value);
function themeSelected(theme: { id:string }) {
 themeId.value = theme.id;
 showSelector.value = false;
}
</script>

<template>
 <div id="full_page_container">
  <ThemeSelector v-if="showSelector" heading-for="Create a video" @theme-clicked="themeSelected" />
  <Html5Studio v-else :theme-id="themeId" />
 </div>
</template>

<style scoped>
#full_page_container{padding:0;width:100%;height:100%;overflow:hidden}
</style>
