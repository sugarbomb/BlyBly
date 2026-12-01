import type { APIMAP, Message } from '../../utils'
import { AHS } from '../../utils'

async function reportLiveTrace(message: Message) {
  const params = new URLSearchParams({
    sessionID: String(message.sessionID ?? ''),
    group_id: String(message.group_id ?? 0),
    biz: String(message.biz || 'live'),
    event_id: String(message.event_id || 'live_card_show'),
    rule_key: String(message.rule_key ?? ''),
    special_id: String(message.special_id ?? 0),
    roomid: String(message.roomid ?? ''),
    parent_id: String(message.parent_id ?? ''),
    area_id: String(message.area_id ?? ''),
    page: String(message.page ?? 0),
    position: String(message.position ?? 0),
    platform: String(message.platform || 'web'),
  })

  const response = await fetch(`https://live-trace.bilibili.com/xlive/data-interface/v1/index/log?${params.toString()}`, {
    method: 'GET',
    credentials: message.isGuest ? 'omit' : 'include',
  })

  const text = await response.text()
  if (!text)
    return { code: 0 }
  try {
    return JSON.parse(text)
  }
  catch {
    return { code: 0, raw: text }
  }
}

const API_LIVE = {
  // https://socialsisteryi.github.io/bilibili-API-collect/docs/live/follow_up_live.html#%E7%94%A8%E6%88%B7%E5%85%B3%E6%B3%A8%E7%9A%84%E6%89%80%E6%9C%89up%E7%9A%84%E7%9B%B4%E6%92%AD%E6%83%85%E5%86%B5
  getFollowingLiveList: {
    url: 'https://api.live.bilibili.com/xlive/web-ucenter/user/following',
    _fetch: {
      method: 'get',
    },
    params: {
      page: 1,
      page_size: 9,
      ignoreRecord: 1,
      hit_ab: true,
    },
    afterHandle: AHS.J_D,
  },
  getFollowingLiveList2026: {
    url: 'https://api.live.bilibili.com/xlive/web-interface/v1/index/getListV2',
    _fetch: {
      method: 'get',
      credentials: 'include',
    },
    useCookie: false,
    params: {
      platform: 'web',
      page: 1,
      web_location: '444.7',
    },
    afterHandle: AHS.J_D,
  },
  getFollowingLiveList2026Guest: {
    url: 'https://api.live.bilibili.com/xlive/web-interface/v1/index/getList',
    _fetch: {
      method: 'get',
      credentials: 'omit',
    },
    useCookie: false,
    params: {
      platform: 'web',
      page: 1,
      web_location: '444.7',
    },
    afterHandle: AHS.J_D,
  },
  reportLiveTrace,
} satisfies APIMAP

export default API_LIVE
