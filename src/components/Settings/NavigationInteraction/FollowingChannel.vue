<script setup lang="ts">
import { settings } from '~/logic'

import SettingsItem from '../components/SettingsItem.vue'
import SettingsItemGroup from '../components/SettingsItemGroup.vue'
</script>

<template>
  <SettingsItemGroup :title="$t('home.following')">
    <SettingsItem :title="$t('settings.following_up_navigation')">
      <Radio v-model="settings.followingTabShowUpNavigation" />
    </SettingsItem>
  </SettingsItemGroup>
</template>
