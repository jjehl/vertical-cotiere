<script setup lang="ts">
import type {PublicationSummary} from '#shared/types';
import {isSideways,mediaCountLabel} from '#shared/gallery';
import {dateLabel,eventDateLabel} from '#shared/dates';
defineProps<{publication:PublicationSummary}>();
</script>
<template>
  <NuxtLink :to="`/vie-du-club/${publication.slug}`" class="news-card publication-card" :class="{'publication-card-text':!publication.image}">
    <div v-if="publication.image" class="news-image album-preview" :class="{'photo-sideways':isSideways(publication.imageRotation)}">
      <AlbumVideoPreview v-if="publication.coverIsVideo" :src="publication.image"/>
      <img v-else
        :src="publication.image"
        :srcset="publication.imageSrcset"
        sizes="auto, (max-width: 760px) 88vw, (max-width: 1100px) calc((88vw - 56px) / 3), (max-width: 1600px) calc((85vw - 56px) / 3), 435px"
        :alt="publication.imageAlt"
        :style="{objectPosition:publication.imagePosition,rotate:publication.imageRotation ? publication.imageRotation+'deg' : undefined}"
        width="640" height="420" loading="lazy"
      >
      <span v-if="publication.photoCount||publication.videoCount">{{mediaCountLabel(publication.photoCount,publication.videoCount)}}</span>
    </div>
    <div class="news-meta"><template v-if="publication.meeting">Rendez-vous · {{eventDateLabel(publication.meeting)}}</template><template v-else-if="publication.date">{{dateLabel(publication.date)}}</template><template v-else>Archives du club</template></div>
    <h3>{{publication.title}}</h3>
    <p v-if="publication.summary">{{publication.summary}}</p>
    <span class="text-link">Lire la suite <ArrowIcon/></span>
  </NuxtLink>
</template>
