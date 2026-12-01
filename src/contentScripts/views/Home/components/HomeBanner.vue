<script setup lang="ts">
import { useElementSize } from '@vueuse/core'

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
  )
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
  const tx = layer.translate?.initial?.[0] ?? 0
  const ty = layer.translate?.initial?.[1] ?? 0
  const scale = layer.scale?.initial ?? 1
  const rotate = layer.rotate?.initial ?? 0
  const blur = Math.max(0, layer.blur?.initial ?? 0)
  const opacity = Math.min(1, Math.max(0, layer.opacity?.initial ?? 1))

  return {
    transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rotate}deg) scale(${scale})`,
    filter: blur > 0 ? `blur(${blur}px)` : undefined,
    opacity,
  }
}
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
}

.banner-media {
  display: block;
  max-width: none;
  width: auto;
  height: auto;
}
</style>
