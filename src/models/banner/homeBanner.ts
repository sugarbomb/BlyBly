export type HomeBannerTheme = 'light' | 'dark' | 'auto' | string

export interface HomeBannerPreset {
  id: string
  name: string
  url: string
  thumbnail?: string
  /** 主体标记（如亮/暗主题或活动/季节主题标识） */
  theme: HomeBannerTheme
  assetBaseDir?: string
  layers?: BannerSplitLayerItem[]
}

export interface HomeBannerResult {
  code: number
  message: string
  ttl: number
  data?: HomeBannerData
}

export interface HomeBannerData {
  id?: number
  name: string
  pic: string
  litpic: string
  url: string
  is_split_layer: number
  split_layer: string
  request_id?: string
  theme?: HomeBannerTheme
}

export interface BannerSplitLayerResource {
  id?: number
  src: string
  name?: string
}

export interface BannerSplitLayerNumeric {
  initial?: number
  offset?: number
  offsetCurve?: number[]
}

export interface BannerSplitLayerTranslate {
  initial?: [number, number]
  offset?: [number, number]
  offsetCurve?: number[]
}

export interface BannerSplitLayerItem {
  id?: number
  name?: string
  resources: BannerSplitLayerResource[]
  scale?: BannerSplitLayerNumeric
  rotate?: BannerSplitLayerNumeric
  translate?: BannerSplitLayerTranslate
  blur?: BannerSplitLayerNumeric
  opacity?: BannerSplitLayerNumeric
}

export interface BannerSplitLayer {
  version?: string
  layers: BannerSplitLayerItem[]
}
