<script setup lang="ts">
import { isSideways, type AlbumPhoto } from '#shared/gallery';

const props = defineProps<{ photo: AlbumPhoto }>();
const sideways = computed(() => isSideways(props.photo.rotation));
const surface = ref<HTMLDivElement>();
const image = ref<HTMLImageElement>();
const scale = ref(1);
const offset = ref({ x: 0, y: 0 });
let drag: { id: number; x: number; y: number } | null = null;
let observer: ResizeObserver | undefined;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function positionImage(x: number, y: number) {
  const frame = surface.value;
  const img = image.value;
  if (!frame || !img?.naturalWidth || !img.naturalHeight) return;
  const { width, height } = frame.getBoundingClientRect();
  const photoWidth = sideways.value ? img.naturalHeight : img.naturalWidth;
  const photoHeight = sideways.value ? img.naturalWidth : img.naturalHeight;
  const fit = Math.min(width / photoWidth, height / photoHeight);
  // Only pan along an axis when the visible image exceeds the frame on that axis.
  const maxX = Math.max(0, (photoWidth * fit * scale.value - width) / 2);
  const maxY = Math.max(0, (photoHeight * fit * scale.value - height) / 2);
  offset.value = { x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
}

function zoomAtPointer(event: WheelEvent) {
  if (event.ctrlKey || event.metaKey || !event.deltaY || !surface.value) return;
  event.preventDefault();
  if (!image.value?.naturalWidth) return;
  const frame = surface.value.getBoundingClientRect();
  const unit = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 16
    : event.deltaMode === WheelEvent.DOM_DELTA_PAGE ? frame.height : 1;
  const nextScale = clamp(scale.value * Math.exp(-event.deltaY * unit / 500), 1, 5);
  if (nextScale === scale.value) return;
  const ratio = nextScale / scale.value;
  const x = event.clientX - frame.left - frame.width / 2;
  const y = event.clientY - frame.top - frame.height / 2;
  scale.value = nextScale;
  positionImage(x + (offset.value.x - x) * ratio, y + (offset.value.y - y) * ratio);
}

function startPan(event: PointerEvent) {
  if (scale.value === 1 || !event.isPrimary || event.button !== 0) return;
  surface.value?.setPointerCapture(event.pointerId);
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
}

function pan(event: PointerEvent) {
  if (drag?.id !== event.pointerId) return;
  positionImage(offset.value.x + event.clientX - drag.x, offset.value.y + event.clientY - drag.y);
  drag.x = event.clientX;
  drag.y = event.clientY;
}

function endPan(event: PointerEvent) {
  if (drag?.id === event.pointerId) drag = null;
}

onMounted(() => {
  observer = new ResizeObserver(() => {
    if (scale.value > 1) positionImage(offset.value.x, offset.value.y);
  });
  observer.observe(surface.value!);
});
onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div ref="surface" class="photo-zoom-surface" :class="{ 'photo-zoomed': scale > 1, 'photo-sideways': sideways }"
    title="Molette pour zoomer. Faites glisser la photo agrandie pour vous déplacer."
    @wheel="zoomAtPointer" @pointerdown="startPan" @pointermove="pan"
    @pointerup="endPan" @pointercancel="endPan" @lostpointercapture="endPan">
    <img ref="image" :src="photo.src" :alt="photo.title" :width="photo.width" :height="photo.height"
      :draggable="false" :style="{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale}) rotate(${photo.rotation || 0}deg)` }">
  </div>
</template>
