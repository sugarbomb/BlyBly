<script setup lang="ts">
import { useElementSize, useEventListener } from '@vueuse/core'

import type { BannerSplitLayerItem } from '~/models/banner/homeBanner'
import { removeHttpFromUrl } from '~/utils/main'

const props = defineProps<{
  bannerUrl: string
  layers?: BannerSplitLayerItem[]
  assetBaseDir?: string
  title?: string
}>()

const containerRef = ref<HTMLElement>()
const { width: containerWidth, height: containerHeight } = useElementSize(containerRef)
const bgSize = ref<{ width: number, height: number } | null>(null)
const progress = ref(0)
let initX = 0
let isTracking = false

watch(() => props.layers, () => {
  bgSize.value = null
})

const stageWidth = computed(() => bgSize.value?.width ?? 1600)
const stageHeight = computed(() => bgSize.value?.height ?? 180)

const stageScale = computed(() => {
  if (!containerWidth.value || !containerHeight.value)
    return 1
  return Math.max(
    containerWidth.value / stageWidth.value,
    containerHeight.value / stageHeight.value,
  ) * 1.06
})

const stageStyle = computed(() => ({
  width: `${stageWidth.value}px`,
  height: `${stageHeight.value}px`,
  transform: `scale(${stageScale.value})`,
}))

function onLayerLoad(index: number, e: Event) {
  if (index !== 0 || !props.layers?.[0])
    return
  const img = e.target as HTMLImageElement | null
  if (!img?.naturalWidth || !img?.naturalHeight)
    return
  const initialScale = props.layers[0].scale?.initial ?? 1
  bgSize.value = {
    width: Math.round(img.naturalWidth * initialScale),
    height: Math.round(img.naturalHeight * initialScale),
  }
}

function resolveSrc(src?: string) {
  if (!src)
    return ''
  if (props.assetBaseDir && !/^(?:https?:|\/\/|data:|blob:)/.test(src)) {
    const filename = src.split('/').pop()
    if (filename)
      return browser.runtime.getURL(`${props.assetBaseDir}/${filename}`)
  }
  if (/^(?:https?:|\/\/|data:|blob:)/.test(src))
    return removeHttpFromUrl(src)
  return browser.runtime.getURL(src)
}

function isVideoSrc(src: string) {
  return /\.(?:mp4|webm)(?:\?|$)/i.test(src)
}

function getLayerStyle(layer: BannerSplitLayerItem) {
  const p = progress.value
  const tx = (layer.translate?.initial?.[0] ?? 0) + (layer.translate?.offset?.[0] ?? 0) * p
  const ty = (layer.translate?.initial?.[1] ?? 0) + (layer.translate?.offset?.[1] ?? 0) * p
  const scale = (layer.scale?.initial ?? 1) + (layer.scale?.offset ?? 0) * p
  const rotate = (layer.rotate?.initial ?? 0) + (layer.rotate?.offset ?? 0) * p
  const blur = Math.max(0, (layer.blur?.initial ?? 0) + (layer.blur?.offset ?? 0) * p)
  const opacity = Math.min(1, Math.max(0, (layer.opacity?.initial ?? 1) + (layer.opacity?.offset ?? 0) * p))

  return {
    transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rotate}deg) scale(${scale})`,
    filter: blur > 0 ? `blur(${blur}px)` : undefined,
    opacity,
  }
}

useEventListener(window, 'mousemove', (e: MouseEvent) => {
  if (!props.layers?.length || !containerRef.value)
    return

  const rect = containerRef.value.getBoundingClientRect()
  if (e.clientY < rect.top || e.clientY > rect.bottom) {
    if (isTracking) {
      isTracking = false
      progress.value = 0
    }
    return
  }

  if (!isTracking) {
    isTracking = true
    initX = e.clientX
  }
  const width = rect.width || window.innerWidth
  progress.value = Math.max(-0.5, Math.min(0.5, (e.clientX - initX) / width))
})

useEventListener(window, 'mouseleave', () => {
  isTracking = false
  progress.value = 0
})
</script>

<template>
  <div
    ref="containerRef"
    class="home-banner"
    pos="absolute left-0 top-0"
    w-full h-180px pointer-events-none overflow-hidden
    :aria-label="title"
  >
    <div
      v-if="layers?.length"
      class="banner-stage"
      :style="stageStyle"
    >
      <div
        v-for="(layer, index) in layers"
        :key="layer.id ?? index"
        class="banner-layer"
        :class="{ 'is-idle': progress === 0 }"
        :style="getLayerStyle(layer)"
      >
        <template v-if="layer.resources?.[0]?.src">
          <video
            v-if="isVideoSrc(layer.resources[0].src)"
            :src="resolveSrc(layer.resources[0].src)"
            autoplay loop muted playsinline
            class="banner-media"
          />
          <img
            v-else
            :src="resolveSrc(layer.resources[0].src)"
            alt=""
            class="banner-media"
            @load="onLayerLoad(index, $event)"
          >
        </template>
      </div>
    </div>
    <div
      v-else-if="bannerUrl"
      w-full h-full bg="cover center"
      :style="{ backgroundImage: `url('${bannerUrl}')` }"
    />
  </div>
</template>

<style lang="scss" scoped>
.home-banner {
  display: flex;
  align-items: center;
  justify-content: center;
  mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 1) 65%, transparent);
  -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 1) 65%, transparent);
}

.banner-stage {
  position: relative;
  flex-shrink: 0;
  overflow: hidden;
  transform-origin: center center;
}

.banner-layer {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  will-change: transform, opacity;

  &.is-idle {
    transition:
      transform 0.35s ease-out,
      opacity 0.35s ease-out;
  }
}

.banner-media {
  display: block;
  max-width: none;
  width: auto;
  height: auto;
}
</style>
