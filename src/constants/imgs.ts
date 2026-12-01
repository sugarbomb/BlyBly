import type { HomeBannerPreset } from '~/models/banner/homeBanner'

// // @ts-expect-error static banner layers preset js module
// import static2026s1Layers from '../../assets/banners/static2026s1/layers.js'

export const SEARCH_BAR_CHARACTERS: { name: string, url: string }[] = [
  { name: '22 娘', url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/searchBarCharacters/22chan-1.png' },
  { name: '33 娘', url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/searchBarCharacters/33chan-1.png' },
  { name: '22 娘', url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/searchBarCharacters/22chan-2.png' },
  { name: '33 娘', url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/searchBarCharacters/33chan-2.png' },
]

export interface wallpaperItem { name: string, url: string, thumbnail?: string }

export const WALLPAPERS: wallpaperItem[] = [
  // {
  //   name: 'Unsplash Random Nature Image',
  //   url: 'https://source.unsplash.com/1920x1080/?nature',
  //   thumbnail: 'https://source.unsplash.com/1920x1080/?nature',
  // },
  // {
  //   name: 'Unsplash Random Building Image',
  //   url: 'https://source.unsplash.com/1920x1080/?building',
  //   thumbnail: 'https://source.unsplash.com/1920x1080/?building',
  // },
  // {
  //   name: 'Unsplash Random Night Scene Image',
  //   url: 'https://source.unsplash.com/1920x1080/?night-scene',
  //   thumbnail: 'https://source.unsplash.com/1920x1080/?night-scene',
  // },
  {
    name: 'LoremPicsum Random Image',
    url: 'https://picsum.photos/2560/1440/?nature',
    thumbnail: 'https://picsum.photos/2560/1440/?nature',
  },
  {
    name: 'Nicolas Lafargue - Rocky Mountain Cloudscape',
    url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/rocky-mountain-cloudscape.jpg',
    thumbnail: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/rocky-mountain-cloudscape-thumbnail.jpg',
  },
  {
    name: 'Zongnan Bao- Green white mountains',
    url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/green-white-mountains.jpg',
    thumbnail: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/green-white-mountains-thumbnail.jpg',
  },
  {
    name: 'Colin Watts - Night Sky Stars',
    url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/night-sky-stars.jpg',
    thumbnail: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/night-sky-stars-thumbnail.jpg',
  },
  {
    name: 'Ryan Geller - Sailboats moored at Land and Sea Park in The Exumas',
    url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/sailboats-moored-at-the-exumas.jpg',
    thumbnail: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/sailboats-moored-at-the-exumas-thumbnail.jpg',
  },
  {
    name: 'NASA - Outer Space Photo',
    url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/outer-space-photo.jpg',
    thumbnail: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/outer-space-photo-thumbnail.jpg',
  },
  {
    name: 'BML2019 VR (pid: 74271400)',
    url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/bml2019-vr.jpg',
    thumbnail: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/bml2019-vr-thumbnail.jpg',
  },
  {
    name: '2020 拜年祭活动',
    url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/2020-拜年祭活动.jpg',
    thumbnail: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/2020-拜年祭活动-thumbnail.jpg',
  },
  {
    name: '2020 BDF',
    url: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/2020-bdf.jpg',
    thumbnail: 'https://cdn.jsdelivr.net/gh/BewlyBewly/Imgs/wallpapers/2020-bdf-thumbnail.jpg',
  },
]

// 默认首页静态横幅（在线静态图 / 本地回退兜底）
export const DEFAULT_HOME_BANNER_URL = 'assets/banners/local/2026s2.png'

// 本地/内置首页 Banner：将图片放到项目 assets/banners/ 下并在此登记路径即可
// 注意：wxt.config.ts 的 build:publicAssets 目前排除了 assets/banners/static2026s1，后续启用时记得一并放开
export const HOME_BANNERS: HomeBannerPreset[] = [
  // {
  //   id: 'static2026s1',
  //   name: '2026 春',
  //   url: 'assets/banners/static2026s1',
  //   thumbnail: 'assets/banners/static2026s1/7ba90052bb0a7d52ff2e2651c58325176823dab7.png',
  //   theme: 'light',
  //   assetBaseDir: 'assets/banners/static2026s1',
  //   layers: static2026s1Layers as BannerSplitLayerItem[],
  // },
]
