import browser from 'webextension-polyfill'

const NO_COOKIE_SEARCH_RULE_IDS = [101, 102, 103]

const NO_COOKIE_SEARCH_URL_PATTERNS = [
  /^https?:\/\/api\.bilibili\.com\/x\/web-interface\/(?:wbi\/)?search\//,
  /^https?:\/\/s\.search\.bilibili\.com\/main\/suggest/,
]

let noCookieSearchEnabled = false

export function isNoCookieSearchEnabled(): boolean {
  return noCookieSearchEnabled
}

export function shouldStripSearchCookie(url: string, resourceType?: string): boolean {
  if (!noCookieSearchEnabled)
    return false

  if (NO_COOKIE_SEARCH_URL_PATTERNS.some(pattern => pattern.test(url)))
    return true

  if ((resourceType === 'main_frame' || resourceType === 'sub_frame') && /^https?:\/\/search\.bilibili\.com\//.test(url))
    return true

  return false
}

function parseNoCookieSearchMode(raw: unknown): boolean {
  if (!raw)
    return false
  if (typeof raw === 'string') {
    try {
      return Boolean(JSON.parse(raw)?.noCookieSearchMode)
    }
    catch {
      return false
    }
  }
  if (typeof raw === 'object')
    return Boolean((raw as { noCookieSearchMode?: boolean }).noCookieSearchMode)
  return false
}

async function syncDeclarativeNetRequestRules(enabled: boolean): Promise<void> {
  // Firefox uses webRequest.onBeforeSendHeaders in background/main.ts
  // eslint-disable-next-line node/prefer-global/process
  if (process.env.FIREFOX || !browser.declarativeNetRequest?.updateDynamicRules)
    return

  const removeCookieAction = {
    type: 'modifyHeaders' as const,
    requestHeaders: [
      {
        header: 'cookie',
        operation: 'remove' as const,
      },
    ],
  }

  const addRules = enabled
    ? [
        {
          id: 101,
          priority: 2,
          action: removeCookieAction,
          condition: {
            urlFilter: '||api.bilibili.com/x/web-interface/*search/',
            resourceTypes: ['xmlhttprequest' as const],
          },
        },
        {
          id: 102,
          priority: 2,
          action: removeCookieAction,
          condition: {
            urlFilter: '||s.search.bilibili.com/main/suggest',
            resourceTypes: ['xmlhttprequest' as const],
          },
        },
        {
          id: 103,
          priority: 2,
          action: removeCookieAction,
          condition: {
            urlFilter: '||search.bilibili.com/',
            resourceTypes: ['main_frame' as const, 'sub_frame' as const],
          },
        },
      ]
    : []

  await browser.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: NO_COOKIE_SEARCH_RULE_IDS,
    addRules,
  })
}

async function applyNoCookieSearchSetting(rawSettings: unknown): Promise<void> {
  noCookieSearchEnabled = parseNoCookieSearchMode(rawSettings)
  try {
    await syncDeclarativeNetRequestRules(noCookieSearchEnabled)
  }
  catch (error) {
    console.error('Failed to update no-cookie search rules:', error)
  }
}

export async function setupNoCookieSearch(): Promise<void> {
  const result = await browser.storage.local.get('settings')
  await applyNoCookieSearchSetting(result.settings)

  browser.storage.onChanged.addListener((changes, areaName) => {
    if (areaName !== 'local' || !changes.settings)
      return
    void applyNoCookieSearchSetting(changes.settings.newValue)
  })
}
