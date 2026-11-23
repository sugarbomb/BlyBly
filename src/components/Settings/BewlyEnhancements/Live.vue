<script lang="ts" setup>
import { settings } from '~/logic'

import SettingsItem from '../components/SettingsItem.vue'
import SettingsItemGroup from '../components/SettingsItemGroup.vue'
</script>

<template>
  <SettingsItemGroup :title="$t('settings.menu_live')">
    <SettingsItem :title="$t('settings.enable_live_recommendation')">
      <Radio v-model="settings.enableLiveRecommendation" />
    </SettingsItem>
    <SettingsItem v-if="settings.enableLiveRecommendation" :title="$t('settings.live_recommendation_guest')">
      <Radio v-model="settings.liveRecommendationGuest" />
    </SettingsItem>
  </SettingsItemGroup>
</template>
