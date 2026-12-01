<script setup lang="ts">
import { useElementSize } from '@vueuse/core'
import { computed, ref } from 'vue'

interface ListItem {
  id: string | number
  name: string
  face: string
  hasUpdate: boolean
}

type ListState = 'normal' | 'panel'

const props = withDefaults(defineProps<{
  items: readonly ListItem[]
  state?: ListState
  label?: string
  showBack?: boolean
  selectedId?: string | number
}>(), {
  state: 'normal',
  label: '关注动态',
  showBack: false,
})

const emit = defineEmits<{
  (e: 'update:state', state: ListState): void
  (e: 'select', item: ListItem): void
  (e: 'back'): void
}>()

const updatedItems = computed(() => props.items.filter(item => item.hasUpdate))
const containerRef = ref<HTMLElement>()
const { width } = useElementSize(containerRef)
// 每项至少 76px，间距 8px；首按钮和溢出按钮均占一个位置。
const columns = computed(() => Math.max(1, Math.floor((width.value + 8) / 84)))
const hasOverflow = computed(() => props.items.length > columns.value - 1)
const showExpandButton = computed(() => hasOverflow.value && columns.value > 1)
const visibleItems = computed(() => props.state === 'panel'
  ? props.items
  : props.items.slice(0, Math.max(0, columns.value - 1 - Number(showExpandButton.value))))
const summaryLabel = computed(() => props.showBack ? '返回' : props.state === 'panel' ? '收起' : '全部')

function handleSummaryClick() {
  if (props.showBack)
    emit('back')
  else
    togglePanel()
}

function isSelected(item: ListItem) {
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
    :style="state === 'normal' ? { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` } : undefined"
    :aria-label="label"
  >
    <button
      type="button"
      class="summary-button"
      :aria-label="showBack ? '返回全部关注动态' : `${label}，${updatedItems.length} 位有更新，${state === 'panel' ? '收起为单行' : '展开全部'}`"
      :aria-expanded="showBack ? undefined : state === 'panel'"
      @click.stop="handleSummaryClick"
    >
      <slot name="summary" :count="updatedItems.length" :state="state">
        <span class="summary-icon">
          <span v-if="showBack" i-tabler:arrow-left aria-hidden="true" />
          <span v-else i-tabler:windmill aria-hidden="true" />
        </span>
        <span class="item-name">{{ summaryLabel }}</span>
      </slot>
    </button>

    <div v-for="item in visibleItems" :key="item.id" class="list-entry">
      <button
        type="button"
        class="item-button"
        :class="{ 'is-selected': isSelected(item) }"
        :aria-pressed="isSelected(item)"
        :aria-label="`${item.name}${item.hasUpdate ? '，有更新' : ''}`"
        :title="item.name"
        @click="emit('select', item)"
      >
        <slot name="item" :item="item">
          <span class="avatar-wrap">
            <img v-if="item.face" :src="item.face" alt="" class="avatar" loading="lazy">
            <span v-else class="avatar avatar-placeholder">{{ item.name.slice(0, 1) }}</span>
            <span v-if="item.hasUpdate" class="update-dot" aria-hidden="true" />
          </span>
          <span class="item-name">{{ item.name }}</span>
        </slot>
      </button>
    </div>
    <button
      v-if="state === 'normal' && showExpandButton"
      key="expand"
      type="button"
      class="state-button"
      aria-label="展开全部"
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
      aria-label="收起为单行"
      :aria-expanded="true"
      @click.stop="togglePanel"
    >
      <span i-tabler:chevron-left aria-hidden="true" />
    </button>

    <div v-if="state === 'panel' && !items.length" class="empty-state">
      <slot name="empty">
        暂无关注
      </slot>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.following-list {
  --uno: "grid items-center gap-2 min-w-0 p-2 text-$bew-text-1 bg-$bew-content border-1 border-solid border-$bew-border-color rounded-$bew-radius";
  box-shadow: var(--bew-shadow-2), var(--bew-shadow-edge-glow-1);
  backdrop-filter: var(--bew-filter-glass-1);

  &.is-panel {
    --uno: "bg-$bew-elevated";
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(76px, 100%), 1fr));
    grid-auto-flow: row;
    grid-auto-rows: 88px;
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
  --uno: "flex flex-col items-center justify-center gap-2 w-full min-w-0 h-88px p-2 rounded-$bew-radius-half cursor-pointer duration-300 bg-transparent hover:bg-$bew-fill-2 border-none text-inherit";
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
  --uno: "absolute right-0 bottom-0 w-10px h-10px rounded-full bg-$bew-theme-color border-2 border-solid border-$bew-content";
}

.item-name {
  --uno: "block w-full text-xs text-center text-$bew-text-2 truncate";
}

.summary-icon {
  --uno: "relative flex items-center justify-center w-10 h-10 text-3xl text-$bew-theme-color";
}

.state-button {
  --uno: "flex items-center justify-center w-full min-w-0 h-88px p-2 bg-transparent border-none rounded-$bew-radius-half text-xl text-$bew-text-2 cursor-pointer duration-300 hover:bg-$bew-fill-2 hover:text-$bew-theme-color";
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
