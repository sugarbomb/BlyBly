export interface FollowingLiveResult2026 {
  code: number
  data: Data
  message: string
  ttl: number
}

export interface Data {
  area_list: unknown[]
  banners: unknown[]
  big_tv_rec_switch: number
  has_more: number
  list: List[]
  my_idols: MyIdols
  recommend_room_list: unknown[]
}

export interface MyIdols {
  list: unknown[]
  more_link: string
  count: number
}

export interface List {
  ad_transparent_content: unknown
  area_v2_id: number
  area_v2_name: string
  area_v2_parent_id: number
  area_v2_parent_name: string
  broadcast_type: number
  click_callback: string
  cover: string
  cover_source: number
  face: string
  flag: number
  follow_status: number
  followers: number
  group_id: number
  head_box: HeadBox | null
  head_box_type: number
  is_ad: boolean
  is_ai: boolean
  is_auto_play: number
  is_nft: number
  keyframe: string
  link: string
  live_key: string
  nft_dmark: string
  online: number
  pendant_Info: Record<string, unknown>
  roomid: number
  session_id: string
  show_ad_icon: boolean
  show_callback: string
  special_id: number
  status: boolean
  sub_session_key: string
  title: string
  trackid: string
  uid: number
  uname: string
  verify: Verify
  watched_show: WatchedShow
}

export interface HeadBox {
  desc: string
  name: string
  value: string
}

export interface Verify {
  desc: string
  role: number
  type: number
}

export interface WatchedShow {
  icon: string
  icon_location: number
  icon_web: string
  num: number
  switch: boolean
  text_large: string
  text_small: string
}
//
