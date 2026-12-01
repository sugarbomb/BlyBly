<script lang="ts" setup>
import { useThrottleFn } from '@vueuse/core'
import { useI18n } from 'vue-i18n'

import { DEFAULT_HOME_BANNER_URL, HOME_BANNERS } from '~/constants/imgs'
import { settings } from '~/logic'

import ChangeWallpaper from '../components/ChangeWallpaper.vue'
import SettingsItem from '../components/SettingsItem.vue'
import SettingsItemGroup from '../components/SettingsItemGroup.vue'

const { t } = useI18n()

const themeColorOptions = computed<Array<string>>(() => {
  return [
    '#22c55e',
    '#34d399',
    '#14b8a6',
    '#06b6d4',
    '#00a1d6',
    '#60a5fa',
    '#3b82f6',
    '#6366f1',
    '#818cf8',
    '#a78bfa',
    '#f46d43',
    '#fb923c',
    '#f59e0b',
    '#eab308',
    '#f43f5e',
    '#fb7299',
    '#fda4af',
  ]
})
const isCustomColor = computed<boolean>(() => {
  return !themeColorOptions.value.includes(settings.value.themeColor)
})
const themeOptions = computed<Array<{ value: string, label: string }>>(() => {
  return [
    {
      label: t('settings.theme_opt.light'),
      value: 'light',
    },
    {
      label: t('settings.theme_opt.dark'),
      value: 'dark',
    },
    {
      label: t('settings.theme_opt.auto'),
      value: 'auto',
    },
  ]
})

watch(() => settings.value.wallpaper, (newValue) => {
  changeWallpaper(newValue)
})

function changeThemeColor(color: string) {
  settings.value.themeColor = color
}
const changeThemeColorThrottle = useThrottleFn((color: string) => changeThemeColor(color), 100)

function changeWallpaper(url: string) {
  // If you had already set the wallpaper, it enables the wallpaper masking to prevent text hard to see
  if (url)
    settings.value.enableWallpaperMasking = true
  else
    settings.value.enableWallpaperMasking = false

  settings.value.wallpaper = url
}

function resolveBannerSrc(url: string) {
  if (!url)
    return ''
  if (/^(?:https?:|\/\/|data:|blob:)/.test(url))
    return url
  return browser.runtime.getURL(url)
}
</script>

<template>
  <div>
    <SettingsItemGroup :title="$t('settings.group_color')">
      <SettingsItem :title="$t('settings.theme')">
        <Select v-model="settings.theme" w-full :options="themeOptions" />
      </SettingsItem>
      <SettingsItem :title="$t('settings.theme_color')">
        <div flex="~ gap-2 wrap" justify-end>
          <div
            v-for="color in themeColorOptions" :key="color"
            w-20px h-20px rounded-8 cursor-pointer transition
            duration-300 box-border
            :style="{
              background: color,
              transform: color === settings.themeColor ? 'scale(1.3)' : 'scale(1)',
              border: color === settings.themeColor ? '2px solid white' : '2px solid transparent',
              boxShadow: color === settings.themeColor ? '0 0 0 1px var(--bew-border-color), var(--bew-shadow-1)' : 'none',
            }"
            @click="changeThemeColor(color)"
          />
          <div
            w-20px h-20px rounded-8 overflow-hidden
            cursor-pointer transition duration-300
            flex="~ items-center justify-center"
            :style="{
              transform: isCustomColor ? 'scale(1.3)' : 'scale(1)',
              border: isCustomColor ? '2px solid white' : `2px solid ${settings.themeColor}`,
              boxShadow: isCustomColor ? '0 0 0 1px var(--bew-border-color), var(--bew-shadow-1)' : 'none',
            }"
          >
            <div
              i-mingcute:color-picker-line pos="absolute" text-white w-12px h-12px
              pointer-events-none
            />
            <input
              :value="settings.themeColor"
              type="color"
              w-30px h-30px p-0 m-0 block
              shrink-0 rounded-8 border-none cursor-pointer
              @input="(e) => changeThemeColorThrottle((e.target as HTMLInputElement)?.value)"
            >
          </div>
        </div>
      </SettingsItem>

      <SettingsItem :title="$t('settings.gradient_theme_color_background')">
        <Radio v-model="settings.useLinearGradientThemeColorBackground" />
      </SettingsItem>
    </SettingsItemGroup>

    <SettingsItemGroup :title="$t('settings.group_layout_switcher')">
      <SettingsItem :title="$t('settings.enable_grid_layout_switcher')">
        <Radio v-model="settings.enableGridLayoutSwitcher" />
      </SettingsItem>
    </SettingsItemGroup>

    <SettingsItemGroup :title="$t('settings.group_banner')">
      <SettingsItem :title="$t('settings.show_home_banner')">
        <Radio v-model="settings.showHomeBanner" />
      </SettingsItem>
      <SettingsItem v-if="settings.showHomeBanner" :title="$t('settings.choose_your_banner')">
        <template #bottom>
          <div grid="~ xl:cols-4 lg:cols-3 cols-2 gap-4">
            <Tooltip placement="top" :content="$t('settings.home_banner_default_tip')" aspect-video>
              <picture
                pos="relative" aspect-video bg="$bew-fill-1" rounded="$bew-radius" overflow-hidden
                un-border="4 transparent" cursor-pointer w-full
                :class="{ 'selected-banner': settings.homeBannerUrl === '' }"
                @click="settings.homeBannerUrl = ''"
              >
                <img
                  :src="resolveBannerSrc(DEFAULT_HOME_BANNER_URL)"
                  :alt="$t('settings.home_banner_default')"
                  w-full h-full object-cover
                  class="img-no-error"
                >
                <span
                  pos="absolute right-1.5 bottom-1.5"
                  px-1.5 py-0.5 rounded="$bew-radius-half"
                  text="11px white" bg="black/55"
                >
                  {{ $t('settings.home_banner_default') }}
                </span>
              </picture>
            </Tooltip>

            <Tooltip placement="top" :content="$t('settings.home_banner_latest_tip')" aspect-video>
              <picture
                aspect-video bg="$bew-fill-1" rounded="$bew-radius" overflow-hidden
                un-border="4 transparent" cursor-pointer w-full
                grid place-items-center
                :class="{ 'selected-banner': settings.homeBannerUrl === 'latest' }"
                @click="settings.homeBannerUrl = 'latest'"
              >
                <div flex="~ col items-center gap-1" text="$bew-text-2">
                  <div i-tabler:sparkles text-2xl />
                  <span text-xs>{{ $t('settings.home_banner_latest') }}</span>
                </div>
              </picture>
            </Tooltip>

            <Tooltip v-for="item in HOME_BANNERS" :key="item.id" placement="top" :content="item.name" aspect-video>
              <picture
                pos="relative" aspect-video bg="$bew-fill-1" rounded="$bew-radius" overflow-hidden
                un-border="4 transparent" cursor-pointer w-full
                :class="{ 'selected-banner': settings.homeBannerUrl === item.url }"
                @click="settings.homeBannerUrl = item.url"
              >
                <img
                  :src="resolveBannerSrc(item.thumbnail || item.url)"
                  :alt="item.name"
                  w-full h-full object-cover
                  class="img-no-error"
                >
                <span
                  v-if="item.theme"
                  pos="absolute right-1.5 bottom-1.5"
                  px-1.5 py-0.5 rounded="$bew-radius-half"
                  text="11px white" bg="black/55"
                >
                  {{ item.theme }}
                </span>
              </picture>
            </Tooltip>
          </div>
        </template>
      </SettingsItem>
    </SettingsItemGroup>

    <ChangeWallpaper type="global" />

    <SettingsItemGroup :title="$t('settings.group_performance')">
      <SettingsItem :title="$t('settings.disable_frosted_glass')">
        <Radio v-model="settings.disableFrostedGlass" />
      </SettingsItem>
      <SettingsItem
        v-if="!settings.disableFrostedGlass"
        :title="$t('settings.reduce_frosted_glass_blur')"
      >
        <Radio v-model="settings.reduceFrostedGlassBlur" />
      </SettingsItem>
      <SettingsItem :title="$t('settings.disable_shadow')">
        <Radio v-model="settings.disableShadow" />
      </SettingsItem>
    </SettingsItemGroup>

    <SettingsItemGroup>
      <SettingsItem :title="$t('settings.customize_css')">
        <Radio v-model="settings.customizeCSS" />
        <template #desc>
          <span text="$bew-error-color">
            {{ $t('settings.customize_css_desc') }}
          </span>
        </template>
        <template v-if="settings.customizeCSS" #bottom>
          <CodeEditor v-model="settings.customizeCSSContent" language="css" @keydown.stop.passive="() => {}" />
        </template>
      </SettingsItem>
    </SettingsItemGroup>
  </div>
</template>

<style lang="scss" scoped>
.selected-banner {
  --uno: "border-$bew-theme-color-60";
}
</style>
