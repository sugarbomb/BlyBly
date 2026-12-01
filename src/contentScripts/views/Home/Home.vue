<script setup lang="ts">
import { useThrottleFn } from '@vueuse/core'

import { useBewlyApp } from '~/composables/useAppProvider'
import { TOP_BAR_VISIBILITY_CHANGE } from '~/constants/globalEvents'
import { HOME_BANNERS } from '~/constants/imgs'
import { gridLayout, settings } from '~/logic'
import type { BannerSplitLayer, BannerSplitLayerItem, HomeBannerResult } from '~/models/banner/homeBanner'
import type { HomeTab } from '~/stores/mainStore'
import { useMainStore } from '~/stores/mainStore'
import api from '~/utils/api'
import { removeHttpFromUrl } from '~/utils/main'
import emitter from '~/utils/mitt'

import HomeBanner from './components/HomeBanner.vue'
import HomeNavigation from './components/HomeNavigation.vue'
import { type HomePageGroupId, HomeSubPage } from './types'

const mainStore = useMainStore()
const { handleBackToTop, scrollbarRef } = useBewlyApp()
const handleThrottledBackToTop = useThrottleFn((targetScrollTop: number = 0) => handleBackToTop(targetScrollTop), 1000)

const activatedPage = ref<HomeSubPage>(HomeSubPage.Ranking)
// Split the page map into 3 groups to keep related sub-pages together.
// 1) ranking/trending imports unchanged
const pagesRankTrending = {
  [HomeSubPage.Ranking]: defineAsyncComponent(() => import('./components/Ranking.vue')),
  [HomeSubPage.WeeklyRanking]: defineAsyncComponent(() => import('./components/WeeklyRanking.vue')),
  [HomeSubPage.Trending]: defineAsyncComponent(() => import('./components/Trending.vue')),

} as const

// 2) following/live
const pagesFollowLive = {
  [HomeSubPage.Following]: defineAsyncComponent(() => import('./components/Following.vue')),
  [HomeSubPage.SubscribedSeries]: defineAsyncComponent(() => import('./components/SubscribedSeries.vue')),
  [HomeSubPage.SubscribedCollection]: defineAsyncComponent(() => import('./components/SubscribedCollection.vue')),
  [HomeSubPage.Live]: defineAsyncComponent(() => import('./components/Live.vue')),
} as const

// 3) subscribed/foryou
const pagesSubForYou = {
  [HomeSubPage.ForYou]: defineAsyncComponent(() => import('./components/ForYouBlyBly.vue')),
  [HomeSubPage.ForYouGuest]: defineAsyncComponent(() => import('./components/ForYouBlyBlyGuest.vue')),
  [HomeSubPage.ForYouTV]: defineAsyncComponent(() => import('./components/ForYouBlyBlyTV.vue')),
} as const

const pagesPartition = {
  [HomeSubPage.PartitionForYou]: defineAsyncComponent(() => import('./components/PartitionForYou.vue')),
} as const

const pages = {
  ...pagesRankTrending,
  ...pagesFollowLive,
  ...pagesSubForYou,
  ...pagesPartition,
} as const
const showSearchPageMode = ref<boolean>(false)
const apiHomeBannerUrl = ref<string>('')
const apiHomeBannerTitle = ref<string>('')
const apiHomeBannerLayers = ref<BannerSplitLayerItem[]>([])
const selectedBannerPreset = computed(() => {
  if (!settings.value.homeBannerUrl)
    return undefined
  return HOME_BANNERS.find(item => item.url === settings.value.homeBannerUrl)
})
const homeBannerUrl = computed(() => {
  if (!settings.value.showHomeBanner || settings.value.useSearchPageModeOnHomePage)
    return ''
  if (selectedBannerPreset.value)
    return selectedBannerPreset.value.layers?.length ? '' : resolveBannerSrc(selectedBannerPreset.value.url)
  return settings.value.homeBannerUrl
    ? resolveBannerSrc(settings.value.homeBannerUrl)
    : apiHomeBannerUrl.value
})
const activeBannerLayers = computed(() => {
  if (!settings.value.showHomeBanner || settings.value.useSearchPageModeOnHomePage)
    return undefined
  if (selectedBannerPreset.value)
    return selectedBannerPreset.value.layers
  if (settings.value.homeBannerUrl)
    return undefined
  return apiHomeBannerLayers.value.length ? apiHomeBannerLayers.value : undefined
})
const activeBannerAssetBaseDir = computed(() => selectedBannerPreset.value?.assetBaseDir)
const activeBannerTitle = computed(() => selectedBannerPreset.value?.name || apiHomeBannerTitle.value)
const shouldMoveTabsUp = ref<boolean>(false)
const tabContentLoading = ref<boolean>(false)
const allTabs = ref<HomeTab[]>([])
const tabsRankTrending = ref<HomeTab[]>([])
const tabsFollowLive = ref<HomeTab[]>([])
const tabsSubForYou = ref<HomeTab[]>([])
const tabGroups = ref<{ id: GroupId, tabs: HomeTab[] }[]>([])
const tabPageRef = ref()
const topBarVisibility = ref<boolean>(false)
const editableTabGroups = computed(() => {
  const tabsByPage = new Map(mainStore.homeTabs.map(tab => [tab.page, tab]))
  return settings.value.homePageGroups.map(group => ({
    id: group.id,
    tabs: group.items.flatMap((item) => {
      const tab = tabsByPage.get(item.page)
      return tab ? [{ ...tab, visible: item.visible }] : []
    }),
  })).filter(group => group.tabs.length)
})

function toggleNavigationTab(groupId: HomePageGroupId, page: HomeSubPage) {
  const item = settings.value.homePageGroups.find(group => group.id === groupId)?.items.find(tab => tab.page === page)
  if (!item)
    return
  const visibleCount = settings.value.homePageGroups.flatMap(group => group.items).filter(tab => tab.visible).length
  if (item.visible && visibleCount <= 1)
    return
  settings.value.homePageGroups = settings.value.homePageGroups.map(group => group.id === groupId
    ? { ...group, items: group.items.map(tab => tab.page === page ? { ...tab, visible: !tab.visible } : tab) }
    : group)
}

function reorderNavigationTabs(groupId: HomePageGroupId, pages: HomeSubPage[]) {
  const group = settings.value.homePageGroups.find(group => group.id === groupId)
  if (!group || pages.length !== group.items.length || new Set(pages).size !== pages.length)
    return
  const itemsByPage = new Map(group.items.map(tab => [tab.page, tab]))
  if (pages.some(page => !itemsByPage.has(page)))
    return
  settings.value.homePageGroups = settings.value.homePageGroups.map(current => current.id === groupId
    ? { ...current, items: pages.map(page => itemsByPage.get(page)!) }
    : current)
}

function swapNavigationGroups(source: HomePageGroupId, target: HomePageGroupId) {
  if (source === target)
    return
  const groups = [...settings.value.homePageGroups]
  const sourceIndex = groups.findIndex(group => group.id === source)
  const targetIndex = groups.findIndex(group => group.id === target)
  if (sourceIndex < 0 || targetIndex < 0)
    return
  const sourceGroup = groups[sourceIndex]
  groups[sourceIndex] = groups[targetIndex]
  groups[targetIndex] = sourceGroup
  settings.value.homePageGroups = groups
}

const GROUP_ORDER = ['rankTrending', 'followLive', 'partition', 'subForYou'] as const
type GroupId = typeof GROUP_ORDER[number]

const groupRankTrending = new Set<HomeSubPage>([HomeSubPage.Ranking, HomeSubPage.WeeklyRanking, HomeSubPage.Trending])
const groupFollowLive = new Set<HomeSubPage>([
  HomeSubPage.Following,
  HomeSubPage.SubscribedSeries,
  HomeSubPage.SubscribedCollection,
  HomeSubPage.Live,
])
const groupSubForYou = new Set<HomeSubPage>([HomeSubPage.ForYou, HomeSubPage.ForYouGuest, HomeSubPage.ForYouTV])
const groupPartition = new Set<HomeSubPage>([HomeSubPage.PartitionForYou])

const GROUP_MATCHER: Record<GroupId, ReadonlySet<HomeSubPage>> = {
  rankTrending: groupRankTrending,
  followLive: groupFollowLive,
  subForYou: groupSubForYou,
  partition: groupPartition,
}

function resolveGroupOrder(groups: { id: string }[]): GroupId[] {
  const order: GroupId[] = []
  for (const group of groups) {
    const id = group?.id as string
    if ((GROUP_ORDER as readonly string[]).includes(id) && !order.includes(id as GroupId))
      order.push(id as GroupId)
  }
  return order.length === GROUP_ORDER.length ? order : [...GROUP_ORDER]
}

function groupsSignature(groups: { id: string, items: { page: HomeSubPage, visible: boolean }[] }[]) {
  return groups
    .map(g => `${g.id}:${g.items.map(i => `${i.page}:${i.visible ? 1 : 0}`).join(',')}`)
    .join('|')
}

function ensureHomePageGroups(allPages: HomeSubPage[]) {
  const allowedPages = new Set(allPages)

  const order = resolveGroupOrder(settings.value.homePageGroups as any)
  const usedPages = new Set<HomeSubPage>()

  const nextGroups = order.map((id) => {
    const matcher = GROUP_MATCHER[id]
    const existingItems = settings.value.homePageGroups.find(g => g.id === id)?.items ?? []
    const items: { page: HomeSubPage, visible: boolean }[] = []

    for (const raw of existingItems) {
      const page = (raw as any)?.page as HomeSubPage
      if (!allowedPages.has(page))
        continue
      if (usedPages.has(page))
        continue
      if (!matcher.has(page))
        continue

      usedPages.add(page)
      items.push({ page, visible: typeof (raw as any)?.visible === 'boolean' ? (raw as any).visible : true })
    }

    for (const page of allPages) {
      if (usedPages.has(page))
        continue
      if (!matcher.has(page))
        continue
      usedPages.add(page)
      items.push({ page, visible: true })
    }

    return { id, items }
  })

  const nextSig = groupsSignature(nextGroups as any)
  const curSig = groupsSignature(settings.value.homePageGroups as any)
  if (nextSig !== curSig)
    settings.value.homePageGroups = nextGroups as any
}

// use Json stringify to watch the changes of the array item properties
watch(() => JSON.stringify(settings.value.homePageGroups), () => {
  computeTabs()
})

function computeTabs(): HomeTab[] {
  const allPages = mainStore.homeTabs.map(tab => tab.page)
  ensureHomePageGroups(allPages)

  const tabI18nKeyByPage = new Map(mainStore.homeTabs.map(t => [t.page, t.i18nKey]))

  const targetTabs: HomeTab[] = []
  const targetTabsByGroup: Record<GroupId, HomeTab[]> = {
    rankTrending: [],
    followLive: [],
    subForYou: [],
    partition: [],
  }

  for (const group of settings.value.homePageGroups) {
    for (const tab of group.items) {
      if (!tab.visible)
        continue

      const tabItem: HomeTab = {
        i18nKey: tabI18nKeyByPage.get(tab.page) || tab.page,
        page: tab.page,
      }
      targetTabs.push(tabItem)

      if (group.id === 'rankTrending' || group.id === 'followLive' || group.id === 'subForYou' || group.id === 'partition')
        targetTabsByGroup[group.id].push(tabItem)
    }
  }

  allTabs.value = targetTabs
  tabsRankTrending.value = targetTabsByGroup.rankTrending
  tabsFollowLive.value = targetTabsByGroup.followLive
  tabsSubForYou.value = targetTabsByGroup.subForYou
  tabGroups.value = settings.value.homePageGroups
    .filter(g => g.id === 'rankTrending' || g.id === 'followLive' || g.id === 'subForYou' || g.id === 'partition')
    .map(g => ({ id: g.id, tabs: targetTabsByGroup[g.id] }))
    .filter(g => g.tabs.length)

  // If current page is hidden, fallback to the first visible tab.
  if (!targetTabs.some(t => t.page === activatedPage.value) && targetTabs.length) {
    activatedPage.value = tabGroups.value[0]?.tabs[0]?.page
  }

  return targetTabs
}

function resolveBannerSrc(url: string) {
  if (!url)
    return ''
  if (/^(?:https?:|\/\/|data:|blob:)/.test(url))
    return url
  return browser.runtime.getURL(url)
}

async function loadHomeBanner() {
  if (!settings.value.showHomeBanner || settings.value.useSearchPageModeOnHomePage || settings.value.homeBannerUrl)
    return
  if (apiHomeBannerUrl.value)
    return

  try {
    const res: HomeBannerResult = await api.banner.getHomeBanner()
    if (res?.code !== 0 || !res.data)
      return

    const rawUrl = res.data.pic || res.data.litpic || ''
    if (rawUrl)
      apiHomeBannerUrl.value = removeHttpFromUrl(String(rawUrl))
    apiHomeBannerTitle.value = res.data.name || ''

    if (res.data.is_split_layer === 1 && res.data.split_layer) {
      try {
        const parsed = JSON.parse(res.data.split_layer) as BannerSplitLayer
        apiHomeBannerLayers.value = Array.isArray(parsed?.layers) ? parsed.layers : []
      }
      catch {
        apiHomeBannerLayers.value = []
      }
    }
    else {
      apiHomeBannerLayers.value = []
    }
  }
  catch (error) {
    console.error('Failed to load home banner:', error)
  }
}

watch(
  [() => settings.value.showHomeBanner, () => settings.value.useSearchPageModeOnHomePage, () => settings.value.homeBannerUrl],
  () => {
    void loadHomeBanner()
  },
)

onMounted(() => {
  void loadHomeBanner()
  showSearchPageMode.value = true
  emitter.off(TOP_BAR_VISIBILITY_CHANGE)
  emitter.on(TOP_BAR_VISIBILITY_CHANGE, (val) => {
    topBarVisibility.value = val
    shouldMoveTabsUp.value = false

    // Allow moving tabs up only when the top bar is not hidden & is set to auto-hide
    // This feature is primarily designed to compatible with the Bilibili Evolved's top bar
    // Even when the BewlyBewly top bar is hidden, the Bilibili Evolved top bar still exists, so not moving up
    if (settings.value.autoHideTopBar && settings.value.showTopBar) {
      if (!settings.value.useSearchPageModeOnHomePage) {
        if (val)
          shouldMoveTabsUp.value = false

        else
          shouldMoveTabsUp.value = true
      }
      else {
        // fix #349
        const osInstance = scrollbarRef.value?.osInstance()
        const scrollTop = osInstance.elements().viewport.scrollTop as number

        if (val)
          shouldMoveTabsUp.value = false

        else if (scrollTop > 510 + 40)
          shouldMoveTabsUp.value = true
      }
    }
  })

  computeTabs()
  if (allTabs.value.length) {
    activatedPage.value = tabGroups.value[0]?.tabs[0]?.page
  }
})

onUnmounted(() => {
  emitter.off(TOP_BAR_VISIBILITY_CHANGE)
})

function handleChangeTab(tab: HomeTab) {
  if (activatedPage.value === tab.page) {
    const osInstance = scrollbarRef.value?.osInstance()
    const scrollTop = osInstance.elements().viewport.scrollTop as number

    if ((!settings.value.useSearchPageModeOnHomePage && scrollTop > 0) || (settings.value.useSearchPageModeOnHomePage && scrollTop > 510)) {
      handleThrottledBackToTop(settings.value.useSearchPageModeOnHomePage ? 510 : 0)
    }
    else {
      if (tabContentLoading.value)
        return
      if (tabPageRef.value) {
        tabPageRef.value.initData()
      }
    }
    return
  }
  else {
    handleThrottledBackToTop(settings.value.useSearchPageModeOnHomePage ? 510 : 0)
  }

  if (tabContentLoading.value)
    toggleTabContentLoading(false)

  activatedPage.value = tab.page
}

function toggleTabContentLoading(loading: boolean) {
  tabContentLoading.value = loading
}
</script>

<template>
  <div>
    <!-- Home top banner -->
    <Transition name="fade">
      <HomeBanner
        v-if="homeBannerUrl || activeBannerLayers?.length"
        :banner-url="homeBannerUrl"
        :layers="activeBannerLayers"
        :asset-base-dir="activeBannerAssetBaseDir"
        :title="activeBannerTitle"
      />
    </Transition>

    <!-- Home search page mode background -->
    <Transition name="bg">
      <div
        v-if="settings.useSearchPageModeOnHomePage && settings.individuallySetSearchPageWallpaper && showSearchPageMode"
        pos="absolute left-0 top-0" w-full h-580px
      >
        <div
          pos="absolute left-0 top-0" w-full h-inherit bg="cover center" z-1
          pointer-events-none
          :style="{
            backgroundImage: `url('${settings.searchPageWallpaper}')`,
            backgroundAttachment: settings.searchPageModeWallpaperFixed ? 'fixed' : 'unset',
          }"
        />
        <!-- background mask -->
        <Transition name="fade">
          <div
            v-if="(!settings.individuallySetSearchPageWallpaper && settings.enableWallpaperMasking) || (settings.searchPageEnableWallpaperMasking)"
            pos="relative left-0 top-0" w-full h-inherit pointer-events-none duration-300
            z-1
            :style="{
              backdropFilter: `blur(${settings.individuallySetSearchPageWallpaper ? settings.searchPageWallpaperBlurIntensity : settings.wallpaperBlurIntensity}px)`,
            }"
          >
            <div
              bg="$bew-homepage-bg" pos="absolute top-0 left-0" w-full h-full
              :style="{
                opacity: `${settings.searchPageWallpaperMaskOpacity}%`,
              }"
            />
          </div>
        </Transition>
      </div>
    </Transition>

    <main>
      <!-- Home search page mode content -->
      <Transition name="content">
        <div
          v-if="settings.useSearchPageModeOnHomePage && showSearchPageMode"
          flex="~ col"
          justify-center
          items-center relative
          w-full z-10 mb-4
          h-500px
        >
          <Logo
            v-if="settings.searchPageShowLogo" :size="180" :color="settings.searchPageLogoColor === 'white' ? 'white' : 'var(--bew-theme-color)'"
            :glow="settings.searchPageLogoGlow"
            m="t--70px b-12" z-1
          />
          <SearchBar
            :darken-on-focus="settings.searchPageDarkenOnSearchFocus"
            :blurred-on-focus="settings.searchPageBlurredOnSearchFocus"
            :focused-character="settings.searchPageSearchBarFocusCharacter"
          />
        </div>
      </Transition>

      <div
        v-if="homeBannerUrl || activeBannerLayers?.length"
        h-96px
      />

      <HomeNavigation
        v-model:grid-layout="gridLayout.home"
        :groups="tabGroups" :active-page="activatedPage"
        :editable-groups="editableTabGroups"
        :loading="tabContentLoading" :move-up="shouldMoveTabsUp"
        :always-show-tabs="settings.alwaysShowTabsOnHomePage"
        :show-grid-layout-switcher="settings.enableGridLayoutSwitcher"
        @select="handleChangeTab"
        @toggle-tab="toggleNavigationTab" @reorder-tabs="reorderNavigationTabs" @swap-groups="swapNavigationGroups"
      />

      <Transition name="page-fade">
        <KeepAlive include="ForYou">
          <Component
            :is="pages[activatedPage]" :key="activatedPage"
            ref="tabPageRef"
            :grid-layout="gridLayout.home"
            :top-bar-visibility="topBarVisibility"
            @before-loading="toggleTabContentLoading(true)"
            @after-loading="toggleTabContentLoading(false)"
          />
        </KeepAlive>
      </Transition>
    </main>
  </div>
</template>

<style scoped lang="scss">
.bg-enter-active,
.bg-leave-active {
  --uno: "duration-1000 ease-in-out";
}
.bg-enter-from,
.bg-leave-to {
  --uno: "h-100vh";
}
.bg-leave-to {
  --uno: "hidden";
}

.content-enter-active,
.content-leave-active {
  --uno: "duration-1000 ease-in-out";
}
.content-enter-from,
.content-leave-to {
  --uno: "opacity-0 h-100vh";
}
.content-leave-to {
  --uno: "hidden";
}
</style>
