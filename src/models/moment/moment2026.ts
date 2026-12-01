export interface MomentResult {
  code: number
  message: string
  ttl: number
  data: Data
}

export interface Data {
  my_info: MyInfo
  live_users: LiveUsers
  up_list: UpList
}

export interface MyInfo {
  mid: string
  name: string
}

export interface LiveUsers {
  count: number
  group: string
  items: LiveUser[]
}

export interface LiveUser {
  face: string
  is_reserve_recall: boolean
  jump_url: string
  mid: string
  room_id: string
  title: string
  uname: string
}

export interface UpList {
  has_more: boolean
  items: UpListItem[]
  offset: string
}

export interface UpListItem {
  face: string
  has_update: boolean
  is_reserve_recall: boolean
  mid: number
  uname: string
}
