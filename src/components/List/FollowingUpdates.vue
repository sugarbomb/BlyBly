<script setup lang="ts" generic="T extends BaseListItem">
import { useElementSize } from '@vueuse/core'
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

export interface BaseListItem {
  id: string | number
  name?: string
  title?: string
  face?: string
  hasUpdate?: boolean
}

type ListState = 'normal' | 'panel'

const props = withDefaults(defineProps<{
  items: readonly T[]
  state?: ListState
  label?: string
  showBack?: boolean
  showRefresh?: boolean
  selectedId?: string | number
  refreshing?: boolean
  itemMinWidth?: number
  itemHeight?: number
  gap?: number
  backLabel?: string
  emptyText?: string
}>(), {
  state: 'normal',
  showBack: false,
  showRefresh: true,
  refreshing: false,
  itemMinWidth: 76,
  itemHeight: 88,
  gap: 8,
})

const emit = defineEmits<{
  (e: 'update:state', state: ListState): void
  (e: 'select', item: T): void
  (e: 'back'): void
  (e: 'refresh'): void
}>()

const { t } = useI18n()
const resolvedLabel = computed(() => props.label || t('home.following_updates.title'))
const containerRef = ref<HTMLElement>()
const { width } = useElementSize(containerRef)
// 根据 itemMinWidth 与 gap 动态计算单行可容纳的列数；返回按钮仅在 showBack 时占首位，展开/刷新按钮占尾部位置。
const columns = computed(() => Math.max(1, Math.floor((width.value + props.gap) / (props.itemMinWidth + props.gap))))
const leadingSlots = computed(() => Number(props.showBack))
const trailingRefreshSlots = computed(() => Number(props.showRefresh))
const hasOverflow = computed(() => props.items.length > Math.max(0, columns.value - leadingSlots.value - trailingRefreshSlots.value))
const showExpandButton = computed(() => hasOverflow.value && columns.value > leadingSlots.value + trailingRefreshSlots.value)
const visibleItems = computed(() => props.state === 'panel'
  ? props.items
  : props.items.slice(0, Math.max(0, columns.value - leadingSlots.value - trailingRefreshSlots.value - Number(showExpandButton.value))))

const listStyle = computed(() => ({
  '--following-item-min-width': `${props.itemMinWidth}px`,
  '--following-item-height': `${props.itemHeight}px`,
  '--following-item-gap': `${props.gap}px`,
  ...(props.state === 'normal' ? { gridTemplateColumns: `repeat(${columns.value}, minmax(0, 1fr))` } : {}),
}))

function getItemLabel(item: T) {
  return item.title || item.name || String(item.id)
}

function getItemAriaLabel(item: T) {
  const baseLabel = getItemLabel(item)
  return item.hasUpdate ? `${baseLabel}, ${t('home.following_updates.has_update')}` : baseLabel
}

function isSelected(item: T) {
  return props.selectedId !== undefined && String(props.selectedId) === String(item.id)
}

function togglePanel() {
  emit('update:state', props.state === 'panel' ? 'normal' : 'panel')
}
</script>

<template>
  <div
    ref="containerRef"
    class="following-list"
    :class="`is-${state}`"
    :style="listStyle"
    :aria-label="resolvedLabel"
  >
    <button
      v-if="showBack"
      type="button"
      class="summary-button"
      :aria-label="$t('home.following_updates.back_aria')"
      @click.stop="emit('back')"
    >
      <span class="summary-icon">
        <span i-tabler:arrow-left aria-hidden="true" />
      </span>
      <span class="item-name">{{ backLabel || $t('home.following_updates.back') }}</span>
    </button>

    <div v-for="item in visibleItems" :key="item.id" class="list-entry">
      <button
        type="button"
        class="item-button"
        :class="{ 'is-selected': isSelected(item) }"
        :aria-pressed="isSelected(item)"
        :aria-label="getItemAriaLabel(item)"
        :title="getItemLabel(item)"
        @click="emit('select', item)"
      >
        <slot name="item" :item="item" :selected="isSelected(item)">
          <span class="avatar-wrap">
            <img v-if="item.face" :src="item.face" alt="" class="avatar" loading="lazy">
            <span v-else class="avatar avatar-placeholder">{{ getItemLabel(item).slice(0, 1) }}</span>
            <span v-if="item.hasUpdate" class="update-dot" aria-hidden="true" />
          </span>
          <span class="item-name">{{ getItemLabel(item) }}</span>
        </slot>
      </button>
    </div>

    <button
      v-if="state === 'normal' && showExpandButton"
      key="expand"
      type="button"
      class="state-button"
      :aria-label="$t('home.following_updates.expand')"
      :aria-expanded="false"
      @click.stop="togglePanel"
    >
      <span i-tabler:chevron-right aria-hidden="true" />
    </button>
    <button
      v-if="state === 'panel'"
      key="collapse"
      type="button"
      class="state-button"
      :aria-label="$t('home.following_updates.collapse')"
      :aria-expanded="true"
      @click.stop="togglePanel"
    >
      <span i-tabler:chevron-left aria-hidden="true" />
    </button>
    <button
      v-if="showRefresh"
      key="refresh"
      type="button"
      class="state-button"
      :aria-label="$t('home.following_updates.refresh_aria')"
      :title="$t('home.following_updates.refresh')"
      :disabled="refreshing"
      @click.stop="emit('refresh')"
    >
      <span i-tabler:refresh :class="{ 'animate-spin': refreshing }" aria-hidden="true" />
    </button>

    <div v-if="state === 'panel' && !items.length" class="empty-state">
      <slot name="empty">
        {{ emptyText || $t('home.following_updates.empty') }}
      </slot>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.following-list {
  --uno: "grid items-center min-w-0 p-2 text-$bew-text-1 bg-transparent rounded-$bew-radius";
  gap: var(--following-item-gap, 8px);

  &.is-panel {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(var(--following-item-min-width, 76px), 100%), 1fr));
    grid-auto-flow: row;
    grid-auto-rows: var(--following-item-height, 88px);
    height: auto;
    max-height: min(60vh, 600px);
    overflow-x: hidden;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
}

.list-entry {
  --uno: "min-w-0";
}

.item-button,
.summary-button {
  --uno: "flex flex-col items-center justify-center gap-2 w-full min-w-0 p-2 rounded-$bew-radius-half cursor-pointer duration-300 bg-transparent hover:bg-$bew-fill-2 border-none text-inherit";
  height: var(--following-item-height, 88px);
}

.item-button {
  --uno: "w-full";

  &.is-selected {
    --uno: "bg-$bew-fill-2 text-$bew-theme-color";
  }
}

.summary-button {
  --uno: "shrink-0 hover:text-$bew-theme-color";
}

.avatar-wrap {
  --uno: "relative block shrink-0 w-10 h-10";
}

.avatar {
  --uno: "block w-full h-full rounded-full object-cover bg-$bew-fill-2";
}

.avatar-placeholder {
  --uno: "flex items-center justify-center";
}

.update-dot {
  --uno: "absolute right-0 bottom-0 w-10px h-10px rounded-full bg-$bew-theme-color border-2 border-solid border-$bew-bg";
}

.item-name {
  --uno: "block w-full text-xs text-center text-$bew-text-2 truncate";
}

.summary-icon {
  --uno: "relative flex items-center justify-center w-10 h-10 text-3xl text-$bew-theme-color";
}

.state-button {
  --uno: "flex items-center justify-center w-full min-w-0 p-2 bg-transparent border-none rounded-$bew-radius-half text-xl text-$bew-text-2 cursor-pointer duration-300 hover:bg-$bew-fill-2 hover:text-$bew-theme-color disabled:opacity-50 disabled:cursor-wait";
  height: var(--following-item-height, 88px);
}

.item-button:focus-visible,
.summary-button:focus-visible,
.state-button:focus-visible {
  outline: 2px solid var(--bew-theme-color);
  outline-offset: -2px;
}

.empty-state {
  --uno: "py-6 text-sm text-center text-$bew-text-2";
  grid-column: 1 / -1;
}
</style>
