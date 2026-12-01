<script lang="ts" setup>
import { useI18n } from 'vue-i18n'

import { settings } from '~/logic'
import { isHomePage } from '~/utils/main'

import { version } from '../../../../package.json'
import SettingsItem from '../components/SettingsItem.vue'
import SettingsItemGroup from '../components/SettingsItemGroup.vue'

const { t, locale } = useI18n()

const langOptions = computed(() => {
  return [
    {
      label: t('settings.select_language_opt.english'),
      value: 'en',
    },
    {
      label: t('settings.select_language_opt.mandarin_cn'),
      value: 'cmn-CN',
    },
    {
      label: `${t('settings.select_language_opt.mandarin_tw')}（暂停更新）`,
      value: 'cmn-TW',
    },
    {
      label: `${t('settings.select_language_opt.jyut')}（暂停更新）`,
      value: 'jyut',
    },
  ]
})

const fontPreferenceOptions = computed(() => {
  return [
    {
      label: t('settings.customize_font_opt.default'),
      value: 'default',
    },
    {
      label: t('settings.customize_font_opt.recommend'),
      value: 'recommend',
    },
    {
      label: t('settings.customize_font_opt.custom'),
      value: 'custom',
    },
  ]
})

watch(() => settings.value.language, (newValue) => {
  locale.value = newValue
})

watch(() => settings.value.useOriginalBilibiliHomepage, () => {
  if (isHomePage())
    location.reload()
})
</script>

<template>
  <div>
    <SettingsItemGroup :title="`功能速览 · v${version}`">
      <SettingsItem title="关键词优先" desc="查看 Bly 增强-搜索 或顶部输入框 开启" />
      <SettingsItem title="直播页推荐（beta）" desc="查看 Bly 增强-直播 开启" />
      <SettingsItem title="关注页动态栏" desc="查看 导航与交互-关注频道 开启" />
    </SettingsItemGroup>

    <SettingsItemGroup :title="$t('settings.group_common')">
      <SettingsItem :title="$t('settings.use_original_bilibili_topbar')">
        <Radio v-model="settings.useOriginalBilibiliTopBar" />
      </SettingsItem>
      <SettingsItem :title="$t('settings.use_original_bilibili_homepage')">
        <template #desc>
          <span color="$bew-error-color" v-text="$t('settings.use_original_bilibili_homepage_desc')" />
        </template>
        <Radio v-model="settings.useOriginalBilibiliHomepage" />
      </SettingsItem>
    </SettingsItemGroup>

    <SettingsItemGroup :title="$t('settings.group_languages_and_fonts')">
      <SettingsItem :title="$t('settings.select_language')">
        <Select
          v-model="settings.language"
          :options="langOptions"
          w="full"
        />
      </SettingsItem>
      <SettingsItem :title="$t('settings.customize_font')">
        <Select
          v-model="settings.customizeFont"
          :options="fontPreferenceOptions"
          w="full"
        />
        <template v-if="settings.customizeFont === 'custom'" #bottom>
          <Input v-model="settings.fontFamily" @keydown.stop.passive="() => {}" />
          <div text="sm $bew-text-2" mt-1 v-html="t('settings.customize_font_desc')" />
        </template>
      </SettingsItem>
      <SettingsItem :title="$t('settings.remove_the_indent_from_chinese_punctuation')" :desc="$t('settings.remove_the_indent_from_chinese_punctuation_desc')">
        <Radio v-model="settings.removeTheIndentFromChinesePunctuation" />
      </SettingsItem>
      <SettingsItem :title="$t('settings.override_danmaku_font')" :desc="$t('settings.override_danmaku_font_desc')">
        <Radio v-model="settings.overrideDanmakuFont" />
      </SettingsItem>
    </SettingsItemGroup>
  </div>
</template>

<style lang="scss" scoped>
</style>
