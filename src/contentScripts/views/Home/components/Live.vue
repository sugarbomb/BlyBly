<script setup lang="ts">
import { useBewlyApp } from '~/composables/useAppProvider'
import type { GridLayoutType } from '~/logic'
import { settings } from '~/logic'
import type { FollowingLiveResult, List as FollowingLiveItem } from '~/models/live/getFollowingLiveList'
import type { FollowingLiveResult2026, List as FollowingLiveItem2026 } from '~/models/live/getFollowingLiveList2026'
import api from '~/utils/api'

type FeedMode = 'following' | 'recommended' | 'guest'

interface LiveTraceMeta {
  sessionID: string
  group_id: number
  special_id: number
  roomid: number
  parent_id: number
  area_id: number
  page: number
  position: number
}

interface LiveCard {
  title: string
  cover: string
  author: { name: string, authorFace: string, mid: number }
  viewStr: string
  tag: string
  roomid: number
  liveStatus: number
  trace?: LiveTraceMeta
}

interface LiveFeedEntry {
  key: string
  item: LiveCard
}

interface LiveHomeResult {
  code: number
  data?: {
    has_more?: number
    room_list: {
      list: FollowingLiveItem2026[]
    }[]
  }
}

type LiveFeedResult = FollowingLiveResult | FollowingLiveResult2026 | LiveHomeResult

const props = defineProps<{
  gridLayout: GridLayoutType
}>()

const emit = defineEmits<{
  (e: 'beforeLoading'): void
  (e: 'afterLoading'): void
}>()

const FOLLOWING_PAGE_SIZE = 9

const gridClass = computed(() => {
  if (props.gridLayout === 'adaptive')
    return 'grid-adaptive'
  if (props.gridLayout === 'twoColumns')
    return 'grid-two-columns'
  return 'grid-one-column'
})

const feedMode = computed<FeedMode>(() => {
  if (!settings.value.enableLiveRecommendation)
    return 'following'

  return settings.value.liveRecommendationGuest ? 'guest' : 'recommended'
})

// const showLiveFeedbackButton = computed(() => {
//   return feedMode.value !== 'following'
//     && settings.value.enableLiveRecommendation
//     && settings.value.liveRecommendationTrace
// })

const videoList = ref<LiveFeedEntry[]>([])
const isLoading = ref(false)
const needToLoginFirst = ref(false)
const noMoreContent = ref(false)
const loadFailed = ref(false)
let page = 1
let feedRevision = 0
let consecutivePagesWithoutNewRooms = 0
const seenRecommendationRooms = new Set<number>()
const reportedShowRooms = new Set<number>()
// const reportedFeedbackRooms = reactive(new Set<number>())

function handleCardShow(card: LiveCard) {
  if (settings.value.liveRecommendationTraceManual || reportedShowRooms.has(card.roomid))
    return

  reportedShowRooms.add(card.roomid)
  sendLiveTrace(card, 'live_card_show', feedMode.value)
}

function handleCardClick(card: LiveCard) {
  sendLiveTrace(card, 'live_card_click', feedMode.value)
}

// function handleLiveFeedback(card: LiveCard) {
//   if (reportedFeedbackRooms.has(card.roomid))
//     return
//
//   reportedFeedbackRooms.add(card.roomid)
//   if (settings.value.liveRecommendationTraceManual)
//     sendLiveTrace(card, 'live_card_click', feedMode.value)
// }

const { handleReachBottom, handlePageRefresh, haveScrollbar } = useBewlyApp()

watch(isLoading, loading => loading ? emit('beforeLoading') : emit('afterLoading'))

onMounted(() => {
  initPageAction()
  watch(feedMode, initData, { immediate: true, flush: 'sync' })
})

onActivated(initPageAction)

function initPageAction() {
  handleReachBottom.value = async () => {
    if (!loadFailed.value)
      await getData()
  }
  handlePageRefresh.value = async () => {
    if (!isLoading.value)
      await initData()
  }
}

async function initData() {
  feedRevision++
  page = 1
  consecutivePagesWithoutNewRooms = 0
  seenRecommendationRooms.clear()
  reportedShowRooms.clear()
  // reportedFeedbackRooms.clear()
  videoList.value = []
  noMoreContent.value = false
  needToLoginFirst.value = false
  isLoading.value = false
  await getData()
}

async function getData() {
  if (isLoading.value || noMoreContent.value)
    return

  const revision = feedRevision
  const mode = feedMode.value
  const isCurrent = () => revision === feedRevision && mode === feedMode.value
  isLoading.value = true
  loadFailed.value = false

  try {
    const batchSize = mode === 'following' ? 3 : 1
    for (let loadedPages = 1; isCurrent() && !noMoreContent.value; loadedPages++) {
      const response = await requestPage(mode)
      if (!isCurrent())
        return

      if (response.code === -101 && mode !== 'guest') {
        noMoreContent.value = true
        needToLoginFirst.value = true
        return
      }

      const result = response.code === 0 ? readPage(response.data) : undefined
      if (!result) {
        loadFailed.value = true
        return
      }

      const addedRooms = appendPage(result.cards, mode)
      consecutivePagesWithoutNewRooms = addedRooms ? 0 : consecutivePagesWithoutNewRooms + 1
      noMoreContent.value = !result.hasMore || consecutivePagesWithoutNewRooms >= 2
      page++

      if (noMoreContent.value || (loadedPages >= batchSize && await haveScrollbar()))
        break
    }
  }
  catch {
    if (isCurrent())
      loadFailed.value = true
  }
  finally {
    if (isCurrent())
      isLoading.value = false
  }
}

function appendPage(cards: LiveCard[], mode: FeedMode): boolean {
  if (mode === 'following') {
    const previousCount = videoList.value.length
    const byRoomId = new Map(videoList.value.map(entry => [entry.item.roomid, entry]))
    for (const item of cards)
      byRoomId.set(item.roomid, { key: String(item.roomid), item })

    videoList.value = [...byRoomId.values()]
    return byRoomId.size > previousCount
  }

  const previousCount = seenRecommendationRooms.size
  for (const card of cards)
    seenRecommendationRooms.add(card.roomid)

  if (seenRecommendationRooms.size === previousCount)
    return false

  videoList.value.push(...cards.map((item, index) => ({ key: `${page}-${index}`, item })))
  return true
}

function sendLiveTrace(card: LiveCard, eventId: 'live_card_show' | 'live_card_click', mode: FeedMode) {
  if (mode === 'following' || !settings.value.enableLiveRecommendation || !settings.value.liveRecommendationTrace || !card.trace)
    return

  void api.live.reportLiveTrace({
    ...card.trace,
    biz: 'live',
    event_id: eventId,
    platform: 'web',
    isGuest: mode === 'guest',
  }).catch(() => {})
}

function requestPage(mode: FeedMode): Promise<LiveFeedResult> {
  if (mode === 'guest')
    return api.live.getFollowingLiveList2026Guest({ page })
  if (mode === 'recommended')
    return api.live.getFollowingLiveList2026({ page })

  return api.live.getFollowingLiveList({ page, page_size: FOLLOWING_PAGE_SIZE })
}

function readPage(data: LiveFeedResult['data']) {
  if (!data)
    return

  if ('list' in data) {
    if (!Array.isArray(data.list))
      return

    return {
      cards: data.list.map((item, index) => toLiveCard(item, index)),
      hasMore: 'has_more' in data ? data.has_more === 1 : data.list.length >= FOLLOWING_PAGE_SIZE,
    }
  }

  if (!Array.isArray(data.room_list))
    return

  const rooms = data.room_list.flatMap(module => Array.isArray(module.list) ? module.list : [])
  return {
    cards: rooms.map((item, index) => toLiveCard(item, index)),
    hasMore: data.has_more === undefined ? rooms.length > 0 : data.has_more === 1,
  }
}

function toLiveCard(item: FollowingLiveItem | FollowingLiveItem2026, position = 0): LiveCard {
  const isFollowingItem = 'room_cover' in item

  return {
    title: item.title,
    cover: isFollowingItem ? item.room_cover : item.cover,
    author: { name: item.uname, authorFace: item.face, mid: item.uid },
    viewStr: isFollowingItem ? item.text_small : (item.watched_show?.text_small ?? ''),
    tag: isFollowingItem ? item.area_name_v2 : item.area_v2_name,
    roomid: item.roomid,
    liveStatus: isFollowingItem ? item.live_status : 1,
    trace: isFollowingItem
      ? undefined
      : {
          sessionID: item.session_id || '',
          group_id: item.group_id ?? 0,
          special_id: item.special_id ?? 0,
          roomid: item.roomid,
          parent_id: item.area_v2_parent_id ?? 0,
          area_id: item.area_v2_id ?? 0,
          page: Math.max(0, page - 1),
          position,
        },
  }
}

function jumpToLoginPage() {
  location.href = 'https://passport.bilibili.com/login'
}

defineExpose({ initData })
</script>

<template>
  <div>
    <Empty v-if="needToLoginFirst" mt-6 :description="$t('common.please_log_in_first')">
      <Button type="primary" @click="jumpToLoginPage">
        {{ $t('common.login') }}
      </Button>
    </Empty>
    <div
      v-else
      m="b-0 t-0" relative w-full h-full
      :class="gridClass"
    >
      <VideoCard
        v-for="video in videoList"
        :key="video.key"
        :video="video.item"
        type="live"
        :show-watcher-later="false"
        :horizontal="gridLayout !== 'adaptive'"
        @mouseenter="handleCardShow(video.item)"
        @click="handleCardClick(video.item)"
      >
        <!-- 暂不注入手动喜欢反馈按钮 -->
        <!-- <template v-if="showLiveFeedbackButton" #coverBottomRight>
          <button
            type="button"
            class="live-feedback-btn"
            :class="{ 'is-reported': reportedFeedbackRooms.has(video.item.roomid) }"
            @click.prevent.stop="handleLiveFeedback(video.item)"
          >
            <span
              :class="reportedFeedbackRooms.has(video.item.roomid) ? 'i-mingcute:heart-fill' : 'i-mingcute:heart-line'"
              text-sm
            />
            <span>
              {{ reportedFeedbackRooms.has(video.item.roomid) ? $t('live_page.recommend_similar_done') : $t('live_page.recommend_similar') }}
            </span>
          </button>
        </template> -->
      </VideoCard>
      <template v-if="isLoading && !videoList.length">
        <VideoCard
          v-for="index in 9"
          :key="`skeleton-${index}`"
          skeleton
          type="live"
          :show-watcher-later="false"
          :horizontal="gridLayout !== 'adaptive'"
        />
      </template>
    </div>

    <Empty v-if="loadFailed" class="pb-4" :description="$t('live_page.load_failed')">
      <Button type="secondary" @click="getData">
        {{ $t('live_page.retry') }}
      </Button>
    </Empty>
    <Empty v-else-if="noMoreContent && !needToLoginFirst" class="pb-4" :description="$t('common.no_more_content')" />
  </div>
</template>

<style lang="scss" scoped>
.grid-adaptive {
  --uno: "grid 2xl:cols-5 xl:cols-4 lg:cols-3 md:cols-2 sm:cols-1 cols-1 gap-5";
}

.grid-two-columns {
  --uno: "grid cols-1 xl:cols-2 gap-4";
}

.grid-one-column {
  --uno: "grid cols-1 gap-4";
}

.live-feedback-btn {
  --uno: "flex items-center gap-1 m-1 px-2 py-1 rounded-$bew-radius text-xs text-white bg-black/60 hover:bg-$bew-theme-color border-none cursor-pointer duration-300";

  &.is-reported {
    --uno: "bg-$bew-theme-color cursor-default";
  }
}
</style>
