import type { APIMAP } from '../../utils'
import { AHS } from '../../utils'

const API_SEARCH = {
  getSearchSuggestion: {
    url: 'https://s.search.bilibili.com/main/suggest',
    _fetch: {
      method: 'get',
    },
    params: {
      term: '',
      highlight: '',
    },
    afterHandle: AHS.J_D,
  },
  getSearchSuggestionNoCookie: {
    url: 'https://s.search.bilibili.com/main/suggest',
    _fetch: {
      method: 'get',
      credentials: 'omit',
    },
    useCookie: false,
    params: {
      term: '',
      highlight: '',
    },
    afterHandle: AHS.J_D,
  },
  searchAllNoCookie: {
    url: 'https://api.bilibili.com/x/web-interface/search/all/v2',
    _fetch: {
      method: 'get',
      credentials: 'omit',
    },
    useCookie: false,
    params: {
      keyword: '',
      page: 1,
      page_size: 20,
    },
    afterHandle: AHS.J_D,
  },
  searchByTypeNoCookie: {
    url: 'https://api.bilibili.com/x/web-interface/search/type',
    _fetch: {
      method: 'get',
      credentials: 'omit',
    },
    useCookie: false,
    params: {
      search_type: 'video',
      keyword: '',
      order: '',
      duration: 0,
      tids: 0,
      page: 1,
      page_size: 20,
    },
    afterHandle: AHS.J_D,
  },
} satisfies APIMAP

export default API_SEARCH
