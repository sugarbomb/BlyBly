<script setup lang="ts">
import { useBewlyApp } from '~/composables/useAppProvider'
import type { GridLayoutType } from '~/logic'
import { settings } from '~/logic'
import api from '~/utils/api'
import { getCSRF, getUserID } from '~/utils/main'

interface FavoriteCollection {
  id: number
  mid: number
  title: string
  cover: string
  intro: string
  media_count: number
  view_count: number
  upper: {
    mid: number
    name: string
    face: string
  }
}

interface FavoriteCollectionResult {
  code: number
  message: string
  data: {
    count: number
    list: FavoriteCollection[] | null
    has_more: boolean
  }
}

interface FavoriteCollectionArchive {
  aid: number
  bvid: string
  duration: number
  pic: string
  pubdate: number
  title: string
  stat: {
    view: number
    danmaku: number
  }
}

interface FavoriteCollectionResourcesResult {
  code: number
  message: string
  data: {
    archives: FavoriteCollectionArchive[] | null
    page: {
      page_num: number
      page_size: number
      total: number
    }
  }
}

interface FavoriteCollectionVideo {
  collection: FavoriteCollection
  video: FavoriteCollectionArchive
}

interface CollectionPreviewReturnState {
  activatedCollectionId?: number
  expandedCollectionIds: number[]
  anchorId: number
  anchorTop?: number
  scrollPositions: { element: HTMLElement, top: number, left: number }[]
}

type CollectionCountSnapshot = Record<string, number>
type CollectionCountHistory = Record<string, CollectionCountSnapshot>

const props = defineProps<{
  gridLayout: GridLayoutType
  topBarVisibility: boolean
}>()

const emit = defineEmits<{
  (e: 'beforeLoading'): void
  (e: 'afterLoading'): void
}>()

const COLLECTION_PREVIEW_SIZE = 4
const COLLECTION_COUNT_STORAGE_KEY = 'blybly-season-local-history'

const { handleBackToTop, handlePageRefresh, handleReachBottom } = useBewlyApp()
const shouldMoveAsideUp = ref(false)
const isCollectionLoading = ref(false)
const needToLoginFirst = ref(false)
const favoriteCollections = ref<FavoriteCollection[]>([])
const collectionPage = ref(1)
const collectionHasMore = ref(false)
const isLoadingMoreCollections = ref(false)
const collectionLoadIndicator = ref<HTMLElement | null>(null)
let collectionLoadObserver: IntersectionObserver | undefined
const activatedCollection = ref<FavoriteCollection>()
const fullCollection = ref<FavoriteCollection>()
const fullCollectionVideos = ref<FavoriteCollectionVideo[]>([])
const isFullCollectionLoading = ref(false)
const fullCollectionPage = ref(1)
const fullCollectionHasMore = ref(true)
const fullCollectionSortReverse = ref(false)
const openedCollectionMenu = ref<number>()
const openedSidebarCollection = ref<FavoriteCollection>()
const sidebarMenuPosition = ref({ top: '0px', left: '0px' })
const collectionActionLoadingIds = reactive(new Set<number>())
const collectionActionError = ref('')
let fullCollectionGeneration = 0
let collectionPreviewReturnState: CollectionPreviewReturnState | undefined
const collectionSectionElements = new Map<number, HTMLElement>()
const collectionPreviewCache = reactive(new Map<number, FavoriteCollectionVideo[]>())
const collectionPreviewSizes = reactive(new Map<number, number>())
const collectionPreviewElements = new Map<number, HTMLElement>()
let collectionPreviewObserver: ResizeObserver | undefined
const expandedCollectionIds = reactive(new Set<number>())
const collectionPreviewLoadingIds = reactive(new Set<number>())
const collectionCountChanges = reactive(new Map<number, number>())
const collectionCountsUserId = ref('')
let collectionPreviewGeneration = 0
let shouldReloadOnActivated = false

const gridClass = computed((): string => {
  if (props.gridLayout === 'adaptive')
    return 'grid-adaptive'
  if (props.gridLayout === 'twoColumns')
    return 'grid-two-columns'
  return 'grid-one-column'
})

const displayedCollections = computed(() => activatedCollection.value
  ? [activatedCollection.value]
  : favoriteCollections.value)

watch(() => props.topBarVisibility, () => {
  shouldMoveAsideUp.value = settings.value.autoHideTopBar
    && settings.value.showTopBar
    && !props.topBarVisibility
})

watch(collectionLoadIndicator, (element, previousElement) => {
  if (previousElement)
    collectionLoadObserver?.unobserve(previousElement)
  if (element) {
    collectionLoadObserver ??= new IntersectionObserver((entries) => {
      if (entries.some(entry => entry.isIntersecting))
        void loadMoreCollections()
    })
    collectionLoadObserver.observe(element)
  }
})

onMounted(() => {
  window.addEventListener('click', closeCollectionMenu)
  window.addEventListener('resize', closeCollectionMenu)
  window.addEventListener('scroll', closeCollectionMenu, true)
  initData()
  initPageAction()
})

onActivated(() => {
  initPageAction()
  if (shouldReloadOnActivated) {
    shouldReloadOnActivated = false
    initData()
  }
})

onDeactivated(() => {
  shouldReloadOnActivated = true
  collectionCountChanges.clear()
  persistCollectionCountSnapshot()
})

onBeforeUnmount(() => {
  collectionSectionElements.clear()
  collectionPreviewObserver?.disconnect()
  collectionPreviewElements.clear()
  window.removeEventListener('click', closeCollectionMenu)
  window.removeEventListener('resize', closeCollectionMenu)
  window.removeEventListener('scroll', closeCollectionMenu, true)
  collectionLoadObserver?.disconnect()
  persistCollectionCountSnapshot()
})

function initPageAction() {
  handleReachBottom.value = async () => {
    if (!fullCollection.value || isFullCollectionLoading.value || !fullCollectionHasMore.value)
      return
    await getFullCollectionVideos()
  }
  handlePageRefresh.value = async () => {
    if (isCollectionLoading.value || isFullCollectionLoading.value || isLoadingMoreCollections.value || collectionActionLoadingIds.size > 0)
      return
    await initData()
  }
}

async function initData() {
  if (isCollectionLoading.value || isLoadingMoreCollections.value)
    return

  emit('beforeLoading')
  try {
    isCollectionLoading.value = true
    collectionPage.value = 1
    collectionHasMore.value = false
    needToLoginFirst.value = false
    fullCollectionVideos.value = []
    fullCollectionPage.value = 1
    fullCollectionHasMore.value = true
    fullCollectionGeneration++
    isFullCollectionLoading.value = false
    expandedCollectionIds.clear()
    collectionPreviewCache.clear()
    collectionPreviewLoadingIds.clear()
    collectionPreviewGeneration++

    try {
      const userId = getUserID()
      const response: FavoriteCollectionResult = await api.favorite.getFavoriteCollections({
        up_mid: userId,
      })

      if (response.code === -101) {
        needToLoginFirst.value = true
        favoriteCollections.value = []
        activatedCollection.value = undefined
        return
      }

      if (response.code !== 0)
        return

      favoriteCollections.value = response.data.list ?? []
      collectionHasMore.value = response.data.has_more
      collectionCountsUserId.value = userId
      await updateCollectionCountChanges(userId)
      if (activatedCollection.value) {
        activatedCollection.value = favoriteCollections.value.find(
          item => item.id === activatedCollection.value?.id,
        )
      }
      if (fullCollection.value) {
        fullCollection.value = favoriteCollections.value.find(
          item => item.id === fullCollection.value?.id,
        )
      }
    }
    finally {
      isCollectionLoading.value = false
    }

    if (fullCollection.value) {
      await getFullCollectionVideos()
    }
    else {
      const initialCollection = activatedCollection.value ?? favoriteCollections.value[0]
      if (initialCollection)
        await toggleCollectionPreview(initialCollection)
    }
  }
  finally {
    isCollectionLoading.value = false
    emit('afterLoading')
  }
}

async function loadMoreCollections() {
  if (isCollectionLoading.value || isLoadingMoreCollections.value || !collectionHasMore.value || collectionActionLoadingIds.size > 0)
    return

  isLoadingMoreCollections.value = true
  try {
    const nextPage = collectionPage.value + 1
    const response: FavoriteCollectionResult = await api.favorite.getFavoriteCollections({
      up_mid: getUserID(),
      pn: nextPage,
    })
    if (response.code !== 0)
      return

    const existingIds = new Set(favoriteCollections.value.map(item => item.id))
    const newCollections = (response.data.list ?? []).filter((item) => {
      if (existingIds.has(item.id))
        return false
      existingIds.add(item.id)
      return true
    })
    const previousSnapshot = await readCollectionCountSnapshot(collectionCountsUserId.value)
    for (const item of newCollections) {
      const previousCount = previousSnapshot?.[String(item.id)]
      if (previousCount !== undefined && Number.isFinite(previousCount)) {
        const change = item.media_count - previousCount
        if (change !== 0)
          collectionCountChanges.set(item.id, change)
      }
    }
    favoriteCollections.value.push(...newCollections)
    collectionPage.value = nextPage
    collectionHasMore.value = response.data.has_more
    await persistCollectionCountSnapshot()
    await nextTick()
    if (collectionHasMore.value && collectionLoadIndicator.value) {
      collectionLoadObserver?.unobserve(collectionLoadIndicator.value)
      collectionLoadObserver?.observe(collectionLoadIndicator.value)
    }
  }
  finally {
    isLoadingMoreCollections.value = false
  }
}

function resetFullCollection() {
  fullCollectionGeneration++
  fullCollection.value = undefined
  fullCollectionVideos.value = []
  fullCollectionPage.value = 1
  fullCollectionHasMore.value = true
  isFullCollectionLoading.value = false
}

async function changeCollection(collection?: FavoriteCollection) {
  if (isCollectionLoading.value)
    return

  collectionPreviewReturnState = undefined
  resetFullCollection()
  activatedCollection.value = collection
  if (!collection) {
    handleBackToTop(settings.value.useSearchPageModeOnHomePage ? 510 : 0)
    return
  }

  if (!expandedCollectionIds.has(collection.id))
    await toggleCollectionPreview(collection)
}

function closeCollectionMenu() {
  openedCollectionMenu.value = undefined
  openedSidebarCollection.value = undefined
}

function toggleCollectionMenu(collection: FavoriteCollection) {
  const wasOpened = openedCollectionMenu.value === collection.id
  closeCollectionMenu()
  if (!wasOpened)
    openedCollectionMenu.value = collection.id
}

function toggleSidebarMenu(event: MouseEvent, collection: FavoriteCollection) {
  const wasOpened = openedSidebarCollection.value?.id === collection.id
  closeCollectionMenu()
  if (wasOpened)
    return

  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  sidebarMenuPosition.value = {
    top: `${Math.max(8, Math.min(rect.bottom + 4, window.innerHeight - 100))}px`,
    left: `${Math.max(8, Math.min(rect.right - 140, window.innerWidth - 148))}px`,
  }
  openedSidebarCollection.value = collection
}

async function unsubscribeCollection(collection: FavoriteCollection) {
  closeCollectionMenu()
  if (collectionActionLoadingIds.size > 0 || isCollectionLoading.value || isLoadingMoreCollections.value)
    return

  collectionActionError.value = ''
  const csrf = getCSRF()
  if (!csrf) {
    collectionActionError.value = '无法获取登录凭证，请重新登录后再试。'
    return
  }

  collectionActionLoadingIds.add(collection.id)
  try {
    const response: { code: number, message: string } = await api.favorite.removeFavoriteCollection({
      season_id: collection.id,
      csrf,
    })
    if (response.code !== 0) {
      collectionActionError.value = response.message || '取消订阅失败，请稍后重试。'
      return
    }

    if (activatedCollection.value?.id === collection.id || fullCollection.value?.id === collection.id)
      await changeCollection()
    favoriteCollections.value = favoriteCollections.value.filter(item => item.id !== collection.id)
    if (openedCollectionMenu.value === collection.id)
      closeCollectionMenu()
    collectionPreviewCache.delete(collection.id)
    expandedCollectionIds.delete(collection.id)
    collectionCountChanges.delete(collection.id)
    // 删除后重新获取列表，避免服务端分页位移导致下一页漏项。
    await initData()
  }
  catch {
    collectionActionError.value = '取消订阅失败，请稍后重试。'
  }
  finally {
    collectionActionLoadingIds.delete(collection.id)
  }
}

async function moveCollectionToTop(collection: FavoriteCollection) {
  closeCollectionMenu()
  if (collectionActionLoadingIds.size > 0 || isCollectionLoading.value || isLoadingMoreCollections.value)
    return

  collectionActionError.value = ''
  const csrf = getCSRF()
  if (!csrf) {
    collectionActionError.value = '无法获取登录凭证，请重新登录后再试。'
    return
  }

  collectionActionLoadingIds.add(collection.id)
  let wasUnsubscribed = false
  try {
    const params = { season_id: collection.id, csrf }
    const removeResponse: { code: number, message: string }
      = await api.favorite.removeFavoriteCollection(params)
    if (removeResponse.code !== 0) {
      collectionActionError.value = removeResponse.message || '移动顶部失败，请稍后重试。'
      return
    }

    wasUnsubscribed = true
    const addResponse: { code: number, message: string }
      = await api.favorite.addFavoriteCollection(params)
    if (addResponse.code !== 0)
      collectionActionError.value = `已取消订阅，但重新收藏失败，请在合集页面重新收藏。${addResponse.message || ''}`
  }
  catch {
    collectionActionError.value = wasUnsubscribed
      ? '已取消订阅，但未能确认重新收藏成功，请在合集页面检查并重新收藏。'
      : '移动顶部失败，请稍后重试。'
  }
  finally {
    try {
      if (wasUnsubscribed)
        await initData()
    }
    catch {
      collectionActionError.value += '列表刷新失败，请刷新页面。'
    }
    collectionActionLoadingIds.delete(collection.id)
  }
}

async function openFullCollection(collection: FavoriteCollection, sortReverse = false) {
  closeCollectionMenu()
  if (isCollectionLoading.value)
    return

  // 切换排序时沿用最初的预览现场。
  if (!fullCollection.value)
    saveCollectionPreviewState(collection)

  fullCollectionGeneration++
  fullCollection.value = collection
  fullCollectionSortReverse.value = sortReverse
  activatedCollection.value = collection
  fullCollectionVideos.value = []
  fullCollectionPage.value = 1
  fullCollectionHasMore.value = true
  isFullCollectionLoading.value = false
  handleBackToTop(settings.value.useSearchPageModeOnHomePage ? 510 : 0)
  await getFullCollectionVideos()
}

function setCollectionSectionElement(element: unknown, collectionId: number) {
  if (element instanceof HTMLElement)
    collectionSectionElements.set(collectionId, element)
  else
    collectionSectionElements.delete(collectionId)
}

function saveCollectionPreviewState(collection: FavoriteCollection) {
  const anchor = collectionSectionElements.get(collection.id)
  const scrollElements = new Set<HTMLElement>()
  let parent = anchor?.parentElement
  while (parent) {
    const style = getComputedStyle(parent)
    if (/auto|scroll|overlay/.test(style.overflowY))
      scrollElements.add(parent)
    const root = parent.getRootNode()
    parent = parent.parentElement ?? (root instanceof ShadowRoot ? root.host as HTMLElement : null)
  }
  if (document.scrollingElement instanceof HTMLElement)
    scrollElements.add(document.scrollingElement)

  collectionPreviewReturnState = {
    activatedCollectionId: activatedCollection.value?.id,
    expandedCollectionIds: [...expandedCollectionIds],
    anchorId: collection.id,
    anchorTop: anchor?.getBoundingClientRect().top,
    scrollPositions: [...scrollElements].map(element => ({
      element,
      top: element.scrollTop,
      left: element.scrollLeft,
    })),
  }
}

async function returnToCollectionPreview() {
  if (isCollectionLoading.value)
    return

  const snapshot = collectionPreviewReturnState
  if (!snapshot) {
    await changeCollection()
    return
  }

  closeCollectionMenu()
  collectionPreviewReturnState = undefined
  resetFullCollection()
  const requestGeneration = fullCollectionGeneration
  activatedCollection.value = favoriteCollections.value.find(item => item.id === snapshot.activatedCollectionId)
  expandedCollectionIds.clear()
  const previewRequests: Promise<void>[] = []
  for (const id of snapshot.expandedCollectionIds) {
    const collection = favoriteCollections.value.find(item => item.id === id)
    if (collection) {
      expandedCollectionIds.add(id)
      previewRequests.push(loadCollectionPreview(collection))
    }
  }
  await Promise.allSettled(previewRequests)
  await nextTick()
  // 等待网格测量与响应式预览数量更新后再恢复位置。
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
  await nextTick()
  await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
  if (requestGeneration !== fullCollectionGeneration)
    return

  for (const { element, top, left } of [...snapshot.scrollPositions].reverse()) {
    if (element.isConnected)
      element.scrollTo({ top, left, behavior: 'instant' })
  }
  const anchor = collectionSectionElements.get(snapshot.anchorId)
  if (anchor && snapshot.anchorTop !== undefined) {
    const scrollPosition = snapshot.scrollPositions.find(({ element }) => element.isConnected && element.scrollHeight > element.clientHeight)
    if (scrollPosition) {
      const { element } = scrollPosition
      element.scrollTo({
        top: element.scrollTop + anchor.getBoundingClientRect().top - snapshot.anchorTop,
        left: element.scrollLeft,
        behavior: 'instant',
      })
    }
  }
}

async function toggleCollectionPreview(collection: FavoriteCollection) {
  if (expandedCollectionIds.has(collection.id)) {
    expandedCollectionIds.delete(collection.id)
    return
  }

  expandedCollectionIds.add(collection.id)
  await loadCollectionPreview(collection)
}

async function loadCollectionPreview(collection: FavoriteCollection) {
  if (collectionPreviewCache.has(collection.id) || collectionPreviewLoadingIds.has(collection.id))
    return

  if (collection.media_count <= 0) {
    collectionPreviewCache.set(collection.id, [])
    return
  }

  collectionPreviewLoadingIds.add(collection.id)
  const requestGeneration = collectionPreviewGeneration

  try {
    const response: FavoriteCollectionResourcesResult
      = await api.favorite.getFavoriteCollectionResources({
        mid: collection.upper.mid || collection.mid,
        season_id: collection.id,
        sort_reverse: true,
        page_num: 1,
        page_size: COLLECTION_PREVIEW_SIZE,
      })

    if (requestGeneration !== collectionPreviewGeneration || response.code !== 0)
      return

    const previewVideos = (response.data.archives ?? [])
      .slice(0, COLLECTION_PREVIEW_SIZE)
      .map(video => ({ collection, video }))
    collectionPreviewCache.set(collection.id, previewVideos)
  }
  finally {
    if (requestGeneration === collectionPreviewGeneration)
      collectionPreviewLoadingIds.delete(collection.id)
  }
}

function getCollectionPreviewSize(collectionId: number) {
  return collectionPreviewSizes.get(collectionId) ?? 1
}

function updateCollectionPreviewSize(collectionId: number, element: HTMLElement) {
  const columns = getComputedStyle(element).gridTemplateColumns.trim()
  const columnCount = columns && columns !== 'none' ? columns.split(/\s+/).length : 1
  collectionPreviewSizes.set(collectionId, Math.min(COLLECTION_PREVIEW_SIZE, columnCount))
}

function observeCollectionPreview(element: unknown, collectionId: number) {
  const previousElement = collectionPreviewElements.get(collectionId)
  if (previousElement === element)
    return
  if (previousElement)
    collectionPreviewObserver?.unobserve(previousElement)
  collectionPreviewElements.delete(collectionId)
  if (!(element instanceof HTMLElement))
    return

  collectionPreviewObserver ??= new ResizeObserver((entries) => {
    for (const entry of entries) {
      for (const [id, previewElement] of collectionPreviewElements) {
        if (previewElement === entry.target)
          updateCollectionPreviewSize(id, previewElement)
      }
    }
  })
  collectionPreviewElements.set(collectionId, element)
  collectionPreviewObserver.observe(element)
  updateCollectionPreviewSize(collectionId, element)
}

watch(gridClass, async () => {
  await nextTick()
  for (const [id, element] of collectionPreviewElements)
    updateCollectionPreviewSize(id, element)
})

function jumpToLoginPage() {
  location.href = 'https://passport.bilibili.com/login'
}

function getCurrentCollectionCountSnapshot(): CollectionCountSnapshot {
  return Object.fromEntries(
    favoriteCollections.value.map(item => [String(item.id), item.media_count]),
  )
}

async function readCollectionCountSnapshot(userId: string) {
  if (!userId)
    return undefined

  const result = await browser.storage.local.get(COLLECTION_COUNT_STORAGE_KEY)
  const history = result[COLLECTION_COUNT_STORAGE_KEY]
  if (!history || typeof history !== 'object' || Array.isArray(history))
    return undefined

  const snapshot = (history as CollectionCountHistory)[userId]
  if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot))
    return undefined

  return snapshot as CollectionCountSnapshot
}

async function updateCollectionCountChanges(userId: string) {
  collectionCountChanges.clear()
  const previousSnapshot = await readCollectionCountSnapshot(userId)

  if (!previousSnapshot) {
    await persistCollectionCountSnapshot()
    return
  }

  favoriteCollections.value.forEach((item) => {
    const previousCount = previousSnapshot[String(item.id)]
    if (!Number.isFinite(previousCount))
      return

    const change = item.media_count - previousCount
    if (change !== 0)
      collectionCountChanges.set(item.id, change)
  })

  await persistCollectionCountSnapshot()
}

async function persistCollectionCountSnapshot() {
  const userId = collectionCountsUserId.value
  if (!userId || !favoriteCollections.value.length)
    return

  const result = await browser.storage.local.get(COLLECTION_COUNT_STORAGE_KEY)
  const storedHistory = result[COLLECTION_COUNT_STORAGE_KEY]
  const history: CollectionCountHistory
    = storedHistory && typeof storedHistory === 'object' && !Array.isArray(storedHistory)
      ? { ...storedHistory as CollectionCountHistory }
      : {}
  history[userId] = { ...history[userId], ...getCurrentCollectionCountSnapshot() }

  await browser.storage.local.set({
    [COLLECTION_COUNT_STORAGE_KEY]: history,
  })
}

function formatCollectionCount(item: FavoriteCollection) {
  const change = collectionCountChanges.get(item.id)
  if (!change)
    return item.media_count.toLocaleString()
  return change > 0 ? `+${change}` : String(change)
}

async function getFullCollectionVideos() {
  const collection = fullCollection.value
  if (!collection || isFullCollectionLoading.value || !fullCollectionHasMore.value)
    return

  isFullCollectionLoading.value = true
  const requestGeneration = fullCollectionGeneration

  try {
    const response: FavoriteCollectionResourcesResult
      = await api.favorite.getFavoriteCollectionResources({
        mid: collection.upper.mid || collection.mid,
        season_id: collection.id,
        page_num: fullCollectionPage.value,
        sort_reverse: fullCollectionSortReverse.value,
        page_size: 30,
      })

    if (requestGeneration !== fullCollectionGeneration)
      return
    if (response.code !== 0) {
      fullCollectionHasMore.value = false
      return
    }

    const existingAids = new Set(fullCollectionVideos.value.map(item => item.video.aid))
    const newVideos = (response.data.archives ?? [])
      .filter((video) => {
        if (existingAids.has(video.aid))
          return false
        existingAids.add(video.aid)
        return true
      })
      .map(video => ({ collection, video }))
    fullCollectionVideos.value.push(...newVideos)

    const { page_num: pageNum, page_size: pageSize, total } = response.data.page
    fullCollectionPage.value = pageNum + 1
    fullCollectionHasMore.value = pageNum * pageSize < total
  }
  finally {
    if (requestGeneration === fullCollectionGeneration)
      isFullCollectionLoading.value = false
  }
}

defineExpose({ initData })
</script>

<template>
  <div flex="~ gap-40px" :data-grid-layout="gridLayout">
    <aside
      pos="sticky top-150px" h="[calc(100vh-140px)]" w-200px shrink-0 duration-300
      ease-in-out
      :class="{ hide: shouldMoveAsideUp }"
    >
      <OverlayScrollbarsComponent
        h-inherit p-20px m--20px defer
        :options="{ overflow: { x: 'hidden' } }"
      >
        <ul flex="~ col gap-2" w-full>
          <li w-full>
            <button
              :class="{ active: !activatedCollection }"
              px-4 lh-30px h-30px w-full rounded="$bew-radius"
              cursor-pointer transition="all 300 ease-out"
              hover:bg="$bew-fill-2" hover:scale-105 un-text="$bew-text-1"
              flex items-center text-left
              @click="changeCollection()"
            >
              {{ $t('ranking.all') }}
            </button>
          </li>
          <li
            v-for="item in favoriteCollections" :key="item.id"
            class="collection-sidebar-item"
            :class="{
              'active': activatedCollection?.id === item.id,
              'collection-has-updates': (collectionCountChanges.get(item.id) ?? 0) > 0,
            }"
            w-full flex items-center gap-2 px-4
            rounded="$bew-radius"
            transition="all 300 ease-out" hover:bg="$bew-fill-2" hover:scale-105
          >
            <button
              class="collection-sidebar-link"
              lh-30px h-30px min-w-0 flex-1 cursor-pointer
              flex items-center text-left
              @click="changeCollection(item)"
            >
              <span min-w-0 flex-1 truncate>{{ item.title }}</span>
            </button>
            <div class="collection-sidebar-trailing">
              <span
                class="collection-count"
                shrink-0 text="xs"
                :class="{
                  'collection-count-increase': (collectionCountChanges.get(item.id) ?? 0) > 0,
                  'collection-count-decrease': (collectionCountChanges.get(item.id) ?? 0) < 0,
                }"
              >
                {{ formatCollectionCount(item) }}
              </span>
              <div
                class="collection-sidebar-more"
                :class="{ 'is-open': openedSidebarCollection?.id === item.id }"
                @click.stop
                @keydown.esc.stop="closeCollectionMenu()"
              >
                <button
                  class="collection-more-button"
                  type="button"
                  :disabled="collectionActionLoadingIds.size > 0 || isCollectionLoading || isLoadingMoreCollections"
                  :aria-expanded="openedSidebarCollection?.id === item.id"
                  :aria-label="`${item.title} 更多操作`"
                  @click="toggleSidebarMenu($event, item)"
                >
                  <span v-if="collectionActionLoadingIds.has(item.id)" i-tabler:loader-2 animate-spin inline-block aria-hidden="true" />
                  <span v-else i-tabler:dots inline-block aria-hidden="true" />
                </button>
              </div>
            </div>
          </li>
          <li
            v-if="collectionHasMore" ref="collectionLoadIndicator" w-full h-30px flex
            items-center justify-center un-text="$bew-text-3" role="status" :aria-label="isLoadingMoreCollections ? '加载中' : '向下滚动加载更多合集'"
          >
            <span v-if="isLoadingMoreCollections">…</span>
            <span v-else i-tabler:chevrons-down inline-block aria-hidden="true" />
          </li>
        </ul>
      </OverlayScrollbarsComponent>
    </aside>

    <main w-full min-w-0>
      <p v-if="collectionActionError" role="alert" text="sm $bew-text-2" mb-4>
        {{ collectionActionError }}
      </p>
      <Empty v-if="needToLoginFirst" mt-6 :description="$t('common.please_log_in_first')">
        <Button type="primary" @click="jumpToLoginPage()">
          {{ $t('common.login') }}
        </Button>
      </Empty>

      <Loading v-else-if="isCollectionLoading" mt-6 />

      <div v-else-if="!fullCollection" flex="~ col gap-4">
        <template v-if="favoriteCollections.length">
          <section
            v-for="collection in displayedCollections"
            :key="collection.id"
            :ref="element => setCollectionSectionElement(element, collection.id)"
            flex="~ col gap-4"
          >
            <div
              class="collection-summary"
              w-full p-3 rounded="$bew-radius" bg="$bew-content-alt-solid"
              flex="~ gap-4" items-center text-left cursor-pointer
              role="button" tabindex="0"
              @click="toggleCollectionPreview(collection)"
              @keydown.enter.self="toggleCollectionPreview(collection)"
              @keydown.space.self.prevent="toggleCollectionPreview(collection)"
            >
              <button
                class="collection-cover-link"
                type="button"
                :aria-label="collection.title"
                @click.stop="openFullCollection(collection)"
              >
                <img
                  :src="collection.cover"
                  :alt="collection.title"
                  w-full h-full object-cover
                  rounded="$bew-radius-half" bg="$bew-skeleton"
                >
              </button>
              <div min-w-0 flex="~ col 1 gap-1">
                <div flex="~ gap-2" items-center min-w-0>
                  <button
                    class="collection-title-link"
                    type="button"
                    @click.stop="openFullCollection(collection, true)"
                  >
                    {{ collection.title }}
                  </button>
                  <div class="collection-more" @click.stop @keydown.esc.stop="closeCollectionMenu()">
                    <button
                      class="collection-more-button"
                      type="button"
                      :aria-expanded="openedCollectionMenu === collection.id"
                      :aria-label="`${collection.title} 更多操作`"
                      @click="toggleCollectionMenu(collection)"
                    >
                      <span i-tabler:dots inline-block aria-hidden="true" />
                    </button>
                    <div v-if="openedCollectionMenu === collection.id" class="collection-more-menu">
                      <button type="button" @click="openFullCollection(collection)">
                        查看全部
                      </button>
                      <button type="button" @click="openFullCollection(collection, true)">
                        倒序查看
                      </button>
                    </div>
                  </div>
                </div>
                <a
                  class="collection-upper-link"
                  :href="`https://space.bilibili.com/${collection.upper.mid || collection.mid}`"
                  target="_blank"
                  rel="noopener noreferrer"
                  truncate
                  @click.stop
                >
                  {{ collection.upper.name }}
                </a>
                <span v-if="collection.intro" text="sm $bew-text-3" truncate>
                  {{ collection.intro }}
                </span>
                <span flex="~ gap-3" items-center text="xs $bew-text-3">
                  <span flex="~ gap-1" items-center>
                    <span i-tabler:stack-2 />
                    {{ collection.media_count.toLocaleString() }}
                  </span>
                  <span flex="~ gap-1" items-center>
                    <span i-tabler:eye />
                    {{ collection.view_count.toLocaleString() }}
                  </span>
                </span>
              </div>
              <span
                i-tabler:chevron-down shrink-0 text="$bew-text-2"
                transition="transform 300 ease-out"
                :class="{ 'rotate-180': expandedCollectionIds.has(collection.id) }"
              />
            </div>

            <div
              v-if="expandedCollectionIds.has(collection.id)"
              :ref="element => observeCollectionPreview(element, collection.id)"
              :class="gridClass"
            >
              <template v-if="collectionPreviewCache.get(collection.id)?.length">
                <VideoCard
                  v-for="item in (collectionPreviewCache.get(collection.id) ?? []).slice(0, getCollectionPreviewSize(collection.id))"
                  :key="`${item.collection.id}-${item.video.aid}`"
                  :video="{
                    id: item.video.aid,
                    duration: item.video.duration,
                    title: item.video.title,
                    cover: item.video.pic,
                    author: {
                      name: item.collection.upper.name,
                      authorFace: item.collection.upper.face,
                      mid: item.collection.upper.mid || item.collection.mid,
                    },
                    view: item.video.stat.view,
                    danmaku: item.video.stat.danmaku,
                    publishedTimestamp: item.video.pubdate,
                    bvid: item.video.bvid,
                  }"
                  :horizontal="gridLayout !== 'adaptive'"
                  w-full
                />
              </template>

              <template v-else-if="collectionPreviewLoadingIds.has(collection.id)">
                <VideoCardSkeleton
                  v-for="item in getCollectionPreviewSize(collection.id)"
                  :key="item"
                  :horizontal="gridLayout !== 'adaptive'"
                />
              </template>

              <Empty v-else col-span-full :description="$t('common.no_more_content')" />
            </div>
          </section>
        </template>

        <Empty v-else mt-6 :description="$t('common.no_more_content')" />
      </div>

      <template v-else>
        <div flex items-center gap-3 mb-4>
          <button
            type="button"
            aria-label="返回预览"
            title="返回预览"
            w-8 h-8 flex items-center justify-center
            rounded="$bew-radius"
            cursor-pointer un-text="$bew-text-2" hover:bg="$bew-fill-2"
            :disabled="isCollectionLoading"
            @click="returnToCollectionPreview()"
          >
            <span i-tabler:arrow-left inline-block aria-hidden="true" />
          </button>
          <div
            w-160px flex rounded="$bew-radius" bg="$bew-fill-1" p-1
            role="group" aria-label="合集视频排序"
          >
            <button
              type="button"
              flex="1 ~" items-center justify-center py-1 cursor-pointer
              text-center rounded="$bew-radius"
              :style="{
                background: !fullCollectionSortReverse ? 'var(--bew-theme-color)' : '',
                color: !fullCollectionSortReverse ? 'white' : '',
              }"
              :aria-pressed="!fullCollectionSortReverse"
              :disabled="isCollectionLoading"
              @click="fullCollectionSortReverse && fullCollection && openFullCollection(fullCollection, false)"
            >
              正序
            </button>
            <button
              type="button"
              flex="1 ~" items-center justify-center py-1 cursor-pointer
              text-center rounded="$bew-radius"
              :style="{
                background: fullCollectionSortReverse ? 'var(--bew-theme-color)' : '',
                color: fullCollectionSortReverse ? 'white' : '',
              }"
              :aria-pressed="fullCollectionSortReverse"
              :disabled="isCollectionLoading"
              @click="!fullCollectionSortReverse && fullCollection && openFullCollection(fullCollection, true)"
            >
              倒序
            </button>
          </div>
        </div>
        <div v-if="fullCollectionVideos.length" :class="gridClass">
          <VideoCard
            v-for="item in fullCollectionVideos"
            :key="`${item.collection.id}-${item.video.aid}`"
            :video="{
              id: item.video.aid,
              duration: item.video.duration,
              title: item.video.title,
              cover: item.video.pic,
              author: {
                name: item.collection.upper.name,
                authorFace: item.collection.upper.face,
                mid: item.collection.upper.mid || item.collection.mid,
              },
              view: item.video.stat.view,
              danmaku: item.video.stat.danmaku,
              publishedTimestamp: item.video.pubdate,
              bvid: item.video.bvid,
            }"
            :horizontal="gridLayout !== 'adaptive'"
            w-full
          />
        </div>

        <div v-else-if="isFullCollectionLoading" :class="gridClass">
          <VideoCardSkeleton
            v-for="item in 10"
            :key="item"
            :horizontal="gridLayout !== 'adaptive'"
          />
        </div>

        <Empty v-else mt-6 :description="$t('common.no_more_content')" />
        <Loading v-if="isFullCollectionLoading && fullCollectionVideos.length" mt-4 />
      </template>
    </main>
    <div
      v-if="openedSidebarCollection"
      class="collection-more-menu collection-sidebar-menu"
      :style="sidebarMenuPosition"
      @click.stop
      @keydown.esc.stop="closeCollectionMenu()"
    >
      <button type="button" @click="moveCollectionToTop(openedSidebarCollection)">
        移动顶部
      </button>
      <button type="button" @click="unsubscribeCollection(openedSidebarCollection)">
        取消订阅
      </button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.active {
  --uno: "scale-110 bg-$bew-theme-color-auto text-$bew-text-auto shadow-$bew-shadow-2";
}

.hide {
  --uno: "h-[calc(100vh-70)] translate-y--70px";
}

.grid-adaptive {
  --uno: "grid 2xl:cols-4 xl:cols-3 lg:cols-2 md:cols-1 sm:cols-1 cols-1 gap-5";
}

.grid-two-columns {
  --uno: "grid cols-1 xl:cols-2 gap-4";
}

.grid-one-column {
  --uno: "grid cols-1 gap-4";
}

.collection-sidebar-item {
  color: var(--bew-text-1);

  &:hover .collection-sidebar-more,
  &:focus-within .collection-sidebar-more,
  &.active .collection-sidebar-more,
  .collection-sidebar-more.is-open {
    opacity: 1;
    pointer-events: auto;
  }

  &:hover .collection-count,
  &:focus-within .collection-count,
  &.active .collection-count,
  &:has(.collection-sidebar-more.is-open) .collection-count {
    visibility: hidden;
  }

  &.active {
    color: var(--bew-text-auto);
  }
}

.collection-sidebar-link {
  padding: 0;
  color: inherit;
  background: transparent;
  border: 0;
}

.collection-sidebar-trailing {
  display: grid;
  flex-shrink: 0;
  align-items: center;
  justify-items: center;

  > * {
    grid-area: 1 / 1;
  }
}

.collection-sidebar-item.collection-has-updates:not(.active) {
  background-color: var(--bew-fill-2);
  background-color: color-mix(in srgb, var(--bew-theme-color) 14%, transparent);

  &:hover,
  &:focus-visible {
    background-color: color-mix(in srgb, var(--bew-theme-color) 22%, transparent);
  }
}

.collection-sidebar-more {
  flex-shrink: 0;
  padding: 1px;
  opacity: 0;
  pointer-events: none;
  transition: opacity 150ms ease;

  .collection-more-button {
    color: inherit;
  }
}

@media (hover: none) {
  .collection-sidebar-trailing .collection-count {
    visibility: hidden;
  }

  .collection-sidebar-more {
    opacity: 1;
    pointer-events: auto;
  }
}

.collection-more {
  position: relative;
  flex-shrink: 0;
}

.collection-more-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  color: var(--bew-text-2);
  cursor: pointer;
  background: transparent;
  border: 0;
  border-radius: var(--bew-radius-half);

  &:hover,
  &[aria-expanded="true"] {
    background: var(--bew-fill-2);
  }

  &:disabled {
    cursor: wait;
    opacity: 0.5;
  }
}

.collection-more-menu {
  position: absolute;
  top: 100%;
  right: 0;
  z-index: 10;
  min-width: 120px;
  padding: 4px;
  background: var(--bew-content-alt-solid);
  border-radius: var(--bew-radius);
  box-shadow: 0 4px 16px var(--bew-shadow-2);

  button {
    display: block;
    width: 100%;
    padding: 8px 12px;
    color: var(--bew-text-1);
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
    background: transparent;
    border: 0;
    border-radius: var(--bew-radius-half);

    &:hover,
    &:focus-visible {
      background: var(--bew-fill-2);
    }
  }
}

.collection-sidebar-menu {
  position: fixed;
  right: auto;
  z-index: 10000;
  min-width: 140px;
}

.collection-upper-link {
  display: inline-block;
  align-self: flex-start;
  width: fit-content;
  min-width: 0;
  max-width: 100%;
  font-size: 0.875rem;
  color: var(--bew-text-2);

  &:hover {
    color: var(--bew-theme-color);
  }
}

.collection-title-link {
  display: inline-block;
  align-self: flex-start;
  min-width: 0;
  width: fit-content;
  max-width: 100%;
  padding: 0;
  overflow: hidden;
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--bew-text-1);
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
  cursor: pointer;
  background: transparent;
  border: 0;
  text-decoration: none;
  text-underline-offset: 3px;
  transition:
    color 200ms ease,
    text-decoration-color 200ms ease;

  &:hover,
  &:focus-visible {
    color: var(--bew-theme-color);
    text-decoration: underline;
  }
}

.collection-cover-link {
  display: block;
  flex-shrink: 0;
  width: 160px;
  padding: 0;
  cursor: pointer;
  background: transparent;
  border: 0;
  aspect-ratio: 16 / 9;
}

.collection-count {
  color: var(--bew-text-3);
}

.collection-count-increase {
  color: var(--bew-theme-color);
}

.collection-count-decrease {
  color: var(--bew-warning-color);
}

.active .collection-count-increase,
.active .collection-count-decrease {
  color: var(--bew-text-auto);
}
</style>
