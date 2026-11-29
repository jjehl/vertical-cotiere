<script setup lang="ts">
defineProps<{src:string}>();
const tile=ref<HTMLElement>();
const visible=ref(false);
let observer:IntersectionObserver|undefined;
onMounted(()=>{
  observer=new IntersectionObserver(entries=>{
    if(entries.some(entry=>entry.isIntersecting)){
      visible.value=true;
      observer?.disconnect();
    }
  },{rootMargin:'200px'});
  observer.observe(tile.value!);
});
onBeforeUnmount(()=>observer?.disconnect());
</script>
<template>
  <span ref="tile" class="album-video-preview" aria-hidden="true">
    <video v-if="visible" :src="src+'#t=0.1'" preload="metadata" playsinline muted tabindex="-1"/>
    <span class="album-video-play">▶</span>
  </span>
</template>
