<script lang="ts" setup>
import { settings } from '~/logic'

import SettingsItem from '../components/SettingsItem.vue'
import SettingsItemGroup from '../components/SettingsItemGroup.vue'

type LiveFeedbackMode = 'off' | 'auto' | 'manual'

const feedbackMode = computed<LiveFeedbackMode>({
  get() {
    if (!settings.value.liveRecommendationTrace)
      return 'off'
    return settings.value.liveRecommendationTraceManual ? 'manual' : 'auto'
  },
  set(mode) {
    if (mode === 'off') {
      settings.value.liveRecommendationTrace = false
      settings.value.liveRecommendationTraceManual = false
    }
    else if (mode === 'auto') {
      settings.value.liveRecommendationTrace = true
      settings.value.liveRecommendationTraceManual = false
    }
    else {
      settings.value.liveRecommendationTrace = true
      settings.value.liveRecommendationTraceManual = true
    }
  },
})

const feedbackOptions: { value: LiveFeedbackMode, labelKey: string }[] = [
  { value: 'off', labelKey: 'settings.live_recommendation_trace_off' },
  { value: 'auto', labelKey: 'settings.live_recommendation_trace' },
  // 暂不开放手动模式
  // { value: 'manual', labelKey: 'settings.live_recommendation_trace_manual' },
]
</script>

<template>
  <SettingsItemGroup :title="$t('settings.group_live_recommendation')">
    <SettingsItem :title="$t('settings.enable_live_recommendation')">
      <Radio v-model="settings.enableLiveRecommendation" />
    </SettingsItem>
    <template v-if="settings.enableLiveRecommendation">
      <!-- 暂不开放游客设置 -->
      <!-- <SettingsItem :title="$t('settings.live_recommendation_guest')">
        <Radio v-model="settings.liveRecommendationGuest" />
      </SettingsItem> -->
      <SettingsItem
        :title="$t('settings.live_recommendation_feedback_mode')"
        :desc="$t('settings.live_recommendation_trace_desc')"
      >
        <div w-full flex rounded="$bew-radius" bg="$bew-fill-1" p-1>
          <div
            v-for="option in feedbackOptions"
            :key="option.value"
            flex="1 ~" items-center justify-center py-1 cursor-pointer
            text-center rounded="$bew-radius"
            :style="{
              background: feedbackMode === option.value ? 'var(--bew-theme-color)' : '',
              color: feedbackMode === option.value ? 'white' : '',
            }"
            @click="feedbackMode = option.value"
          >
            {{ $t(option.labelKey) }}
          </div>
        </div>
      </SettingsItem>
    </template>
  </SettingsItemGroup>
</template>
