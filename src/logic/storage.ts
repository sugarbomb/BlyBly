import type { RecommendationControlSettings, RecommendationLoadTrigger, RecommendationRegion } from '~/components/RecommendationLayout/types'
import { useStorageLocal } from '~/composables/useStorageLocal'
import type { wallpaperItem } from '~/constants/imgs'
import { type HomePageGroup, HomeSubPage } from '~/contentScripts/views/Home/types'
import type { AppPage } from '~/enums/appEnums'

export const storageDemo = useStorageLocal('webext-demo', 'Storage Demo')
export const accessKey = useStorageLocal('accessKey', '')

export interface Settings {
  touchScreenOptimization: boolean
  enableGridLayoutSwitcher: boolean
  enableHorizontalScrolling: boolean

  language: string
  customizeFont: 'default' | 'recommend' | 'custom'
  fontFamily: string
  overrideDanmakuFont: boolean
  removeTheIndentFromChinesePunctuation: boolean

  disableFrostedGlass: boolean
  reduceFrostedGlassBlur: boolean
  disableShadow: boolean

  enableVideoPreview: boolean

  // Link Opening Behavior
  videoCardLinkOpenMode: 'drawer' | 'newTab' | 'currentTab'
  topBarLinkOpenMode: 'currentTab' | 'currentTabIfNotHomepage' | 'newTab'
  searchBarLinkOpenMode: 'currentTab' | 'currentTabIfNotHomepage' | 'newTab'
  closeDrawerWithoutPressingEscAgain: boolean

  blockAds: boolean
  blockTopSearchPageAds: boolean

  enableVideoCtrlBarOnVideoCard: boolean
  hoverVideoCardDelayed: boolean
  videoCardContextMenuGroups: {
    globalBlock: boolean
    blockUserAssistant: boolean
    blockVideoAssistant: boolean
    openWays: boolean
    copyAssistant: boolean
    cover: boolean
  }

  // Desktop & Dock
  useOldTopBar: boolean
  autoHideTopBar: boolean
  showTopBarThemeColorGradient: boolean
  showHomeBanner: boolean
  homeBannerUrl: string
  showBewlyOrBiliTopBarSwitcher: boolean
  showBewlyOrBiliPageSwitcher: boolean
  topBarIconBadges: 'number' | 'dot' | 'none'
  openNotificationsPageAsDrawer: boolean

  alwaysUseDock: boolean
  autoHideDock: boolean
  halfHideDock: boolean
  dockPosition: 'left' | 'right' | 'bottom'
  /** @deprecated use dockItemsConfig instead */
  dockItemVisibilityList: { page: AppPage, visible: boolean }[]
  dockItemsConfig: { page: AppPage, visible: boolean, openInNewTab: boolean, useOriginalBiliPage: boolean }[]
  disableDockGlowingEffect: boolean
  disableLightDarkModeSwitcherOnDock: boolean
  backToTopAndRefreshButtonsAreSeparated: boolean

  sidebarPosition: 'left' | 'right'
  autoHideSidebar: boolean

  theme: 'light' | 'dark' | 'auto'
  themeColor: string
  useLinearGradientThemeColorBackground: boolean
  wallpaperMode: 'buildIn' | 'byUrl'
  wallpaper: string
  enableWallpaperMasking: boolean
  wallpaperMaskOpacity: number
  wallpaperBlurIntensity: number
  locallyUploadedWallpaper: wallpaperItem | null

  customizeCSS: boolean
  customizeCSSContent: string

  searchPageDarkenOnSearchFocus: boolean
  searchPageBlurredOnSearchFocus: boolean
  searchPageLogoColor: 'white' | 'themeColor'
  searchPageLogoGlow: boolean
  searchPageShowLogo: boolean
  searchPageSearchBarFocusCharacter: string
  individuallySetSearchPageWallpaper: boolean
  searchPageWallpaperMode: 'buildIn' | 'byUrl'
  searchPageWallpaper: string
  searchPageEnableWallpaperMasking: boolean
  searchPageWallpaperMaskOpacity: number
  searchPageWallpaperBlurIntensity: number
  noCookieSearchMode: boolean

  recommendationMode: 'web' | 'app'
  forYouCloseAds: boolean
  enableLiveRecommendation: boolean
  liveRecommendationGuest: boolean
  liveRecommendationTrace: boolean
  liveRecommendationTraceManual: boolean
  forYouAdCardHandling: 'remove' | 'mask'
  forYouAutoFeedbackWeb: boolean
  forYouAutoFeedbackWebExcludeTemporaryBlocks: boolean

  // filter setting
  disableFilterForFollowedUser: boolean
  filterOutVerticalVideos: boolean
  enableFilterByViewCount: boolean
  filterByViewCount: number
  enableFilterByDuration: boolean
  filterByDuration: number
  enableFilterByTitle: boolean
  filterByTitle: { keyword: string, remark: string }[]
  enableFilterByUser: boolean
  filterByUser: { keyword: string, remark: string }[]

  // Advanced filter settings
  enableAdvancedFilter: boolean
  advancedFilterGlobalMode: boolean

  followingTabShowLivestreamingVideos: boolean
  followingTabShowUpNavigation: boolean

  homePageGroups: HomePageGroup[]
  alwaysShowTabsOnHomePage: boolean
  showHomeNavigationEditButton: boolean
  useSearchPageModeOnHomePage: boolean
  searchPageModeWallpaperFixed: boolean
  partitionControlRailPosition: 'left' | 'right'
  partitionControlRailHeight: 0 | 1 | 2 | 3 | 4 | 5

  recommendationShowTools: boolean
  recommendationControls: Partial<Record<RecommendationRegion, Partial<RecommendationControlSettings>>>
  recommendationShowNavigation: boolean
  recommendationLoadMode: RecommendationLoadTrigger
  recommendationBottomDistance: number
  recommendationWheelThreshold: number
  recommendationPullThreshold: number
  recommendationAutoFill: boolean
  recommendationFixedItems: number
  recommendationMinItems: number
  recommendationMaxItems: number
  recommendationExtraRows: number

  adaptToOtherPageStyles: boolean
  showTopBar: boolean
  useOriginalBilibiliTopBar: boolean
  useOriginalBilibiliHomepage: boolean
}

export const originalSettings: Settings = {
  touchScreenOptimization: false,
  enableGridLayoutSwitcher: true,
  enableHorizontalScrolling: false,

  language: '',
  customizeFont: 'recommend',
  fontFamily: '',
  overrideDanmakuFont: true,
  removeTheIndentFromChinesePunctuation: false,

  disableFrostedGlass: true,
  reduceFrostedGlassBlur: false,
  disableShadow: false,

  // Link Opening Behavior
  videoCardLinkOpenMode: 'newTab',
  topBarLinkOpenMode: 'currentTabIfNotHomepage',
  searchBarLinkOpenMode: 'currentTabIfNotHomepage',
  closeDrawerWithoutPressingEscAgain: false,

  blockAds: false,
  blockTopSearchPageAds: false,

  enableVideoPreview: true,
  enableVideoCtrlBarOnVideoCard: false,
  hoverVideoCardDelayed: false,
  videoCardContextMenuGroups: {
    globalBlock: false,
    blockUserAssistant: false,
    blockVideoAssistant: false,
    openWays: true,
    copyAssistant: true,
    cover: true,
  },

  // Desktop & Dock
  useOldTopBar: false,
  autoHideTopBar: false,
  showTopBarThemeColorGradient: true,
  showHomeBanner: true,
  homeBannerUrl: '',
  showBewlyOrBiliTopBarSwitcher: true,
  showBewlyOrBiliPageSwitcher: true,
  topBarIconBadges: 'number',
  openNotificationsPageAsDrawer: true,

  alwaysUseDock: false,
  autoHideDock: false,
  halfHideDock: false,
  dockPosition: 'right',
  /** @deprecated use dockItemsConfig instead */
  dockItemVisibilityList: [],
  dockItemsConfig: [],
  disableDockGlowingEffect: false,
  disableLightDarkModeSwitcherOnDock: false,
  backToTopAndRefreshButtonsAreSeparated: true,

  sidebarPosition: 'right',
  autoHideSidebar: false,

  theme: 'auto',
  themeColor: '#00a1d6',
  useLinearGradientThemeColorBackground: false,
  wallpaperMode: 'buildIn',
  wallpaper: '',
  enableWallpaperMasking: false,
  wallpaperMaskOpacity: 80,
  wallpaperBlurIntensity: 0,
  locallyUploadedWallpaper: null,

  customizeCSS: false,
  customizeCSSContent: '',

  searchPageDarkenOnSearchFocus: true,
  searchPageBlurredOnSearchFocus: false,
  searchPageLogoColor: 'themeColor',
  searchPageLogoGlow: true,
  searchPageShowLogo: true,
  searchPageSearchBarFocusCharacter: '',
  individuallySetSearchPageWallpaper: false,
  searchPageWallpaperMode: 'buildIn',
  searchPageWallpaper: '',
  searchPageEnableWallpaperMasking: false,
  searchPageWallpaperMaskOpacity: 0,
  searchPageWallpaperBlurIntensity: 0,
  noCookieSearchMode: false,

  recommendationMode: 'web',
  forYouCloseAds: true,
  enableLiveRecommendation: true,
  liveRecommendationGuest: false,
  liveRecommendationTrace: true,
  liveRecommendationTraceManual: false,
  forYouAdCardHandling: 'remove',
  forYouAutoFeedbackWeb: false,
  forYouAutoFeedbackWebExcludeTemporaryBlocks: true,

  // filter setting
  disableFilterForFollowedUser: false,
  filterOutVerticalVideos: false,
  enableFilterByViewCount: false,
  filterByViewCount: 10000,
  enableFilterByDuration: false,
  filterByDuration: 3600,
  enableFilterByTitle: false,
  filterByTitle: [],
  enableFilterByUser: false,
  filterByUser: [],

  // Advanced filter settings
  enableAdvancedFilter: false,
  advancedFilterGlobalMode: false,

  followingTabShowLivestreamingVideos: false,
  followingTabShowUpNavigation: true,

  homePageGroups: [
    {
      id: 'rankTrending',
      items: [
        { page: HomeSubPage.Ranking, visible: true },
        { page: HomeSubPage.WeeklyRanking, visible: true },
        { page: HomeSubPage.Trending, visible: true },
      ],
    },
    {
      id: 'followLive',
      items: [
        { page: HomeSubPage.Following, visible: true },
        { page: HomeSubPage.SubscribedSeries, visible: true },
        { page: HomeSubPage.SubscribedCollection, visible: true },
        { page: HomeSubPage.Live, visible: true },
      ],
    },
    {
      id: 'partition',
      items: [
        { page: HomeSubPage.PartitionForYou, visible: true },
      ],
    },
    {
      id: 'subForYou',
      items: [
        { page: HomeSubPage.ForYou, visible: true },
      ],
    },
  ],
  alwaysShowTabsOnHomePage: false,
  showHomeNavigationEditButton: true,
  useSearchPageModeOnHomePage: false,
  searchPageModeWallpaperFixed: false,
  partitionControlRailPosition: 'right',
  partitionControlRailHeight: 0,

  recommendationShowTools: true,
  recommendationControls: {},
  recommendationShowNavigation: true,
  recommendationLoadMode: 'manual',
  recommendationBottomDistance: 300,
  recommendationWheelThreshold: 400,
  recommendationPullThreshold: 80,
  recommendationAutoFill: true,
  recommendationFixedItems: 10,
  recommendationMinItems: 4,
  recommendationMaxItems: 30,
  recommendationExtraRows: 0,

  adaptToOtherPageStyles: true,
  showTopBar: true,
  useOriginalBilibiliTopBar: false,
  useOriginalBilibiliHomepage: false,
}

export const settings = useStorageLocal<Settings>('settings', originalSettings, { mergeDefaults: true })

export type GridLayoutType = 'adaptive' | 'twoColumns' | 'oneColumn'

export interface GridLayout {
  home: GridLayoutType
}

export const gridLayout = useStorageLocal<GridLayout>('gridLayout', {
  home: 'adaptive',
}, { mergeDefaults: true })

export const sidePanel = useStorageLocal<{ home: boolean }>('sidePanel', {
  home: true,
}, { mergeDefaults: true })

export type PartitionNavigationMode = 'pick' | 'selected' | 'all'

export interface PartitionRealtimeState {
  showPanel: boolean
  previewEnabled: boolean
  navigationMode?: PartitionNavigationMode
  selectedPartitionIds: Array<string | number>
  navigationPartitionIds?: Array<string | number>
  activePartitionId: string | number | null
}

export const partitionRealtimeState = useStorageLocal<PartitionRealtimeState>('partitionRealtimeState', {
  showPanel: true,
  previewEnabled: false,
  selectedPartitionIds: [],
  activePartitionId: null,
}, { mergeDefaults: true })

export const partitionForYouState = useStorageLocal<PartitionRealtimeState>('partitionForYouState', {
  showPanel: true,
  previewEnabled: false,
  selectedPartitionIds: [],
  navigationPartitionIds: [],
  activePartitionId: null,
}, { mergeDefaults: true })
