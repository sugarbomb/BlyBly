import browser from 'webextension-polyfill'

import { setupApiMsgLstnrs } from './messageListeners/api'
import { setupTabMsgLstnrs } from './messageListeners/tabs'
import { setupNoCookieSearch, shouldStripSearchCookie } from './noCookieSearch'

function suppressExtensionErrorsInBackground() {
  // 避免 Chrome 开发者模式将后台日志和历史异步异常收集到扩展「错误」面板
  console.error = (...args: unknown[]) => {
    console.warn(...args)
  }

  globalThis.addEventListener('error', (event) => {
    event.preventDefault()
  })

  globalThis.addEventListener('unhandledrejection', (event) => {
    event.preventDefault()
  })
}

export function startBackground() {
  suppressExtensionErrorsInBackground()
  browser.runtime.onInstalled.addListener(async () => {
    // eslint-disable-next-line no-console
    console.log('Extension installed')
  })

  function isExtensionUri(url: string) {
    return new URL(url).origin === new URL(browser.runtime.getURL('')).origin
  }

  // eslint-disable-next-line node/prefer-global/process
  if (process.env.FIREFOX) {
    browser.webRequest.onBeforeSendHeaders.addListener(
      async (details: any) => {
        const stripSearchCookie = shouldStripSearchCookie(details.url, details.type)
        const requestHeaders: browser.WebRequest.HttpHeaders = []
        if (details.documentUrl || stripSearchCookie) {
          const url = details.documentUrl ? new URL(details.documentUrl) : null
          const extensionUri = details.documentUrl ? isExtensionUri(details.documentUrl) : false
          details.requestHeaders = details.requestHeaders || []
          for (let i = 0; i < details.requestHeaders.length; i++) {
            const headerName = details.requestHeaders[i].name.toLowerCase()
            if (stripSearchCookie && (headerName === 'cookie' || headerName === 'firefox-multi-account-cookie'))
              continue

            if (url && (headerName === 'origin' || headerName === 'referer'))
              requestHeaders.push({ name: details.requestHeaders[i].name, value: extensionUri ? 'https://www.bilibili.com' : url.origin })
            else
              requestHeaders.push(details.requestHeaders[i])

            if (!stripSearchCookie && details.requestHeaders[i].name === 'firefox-multi-account-cookie') {
              requestHeaders.push({ name: 'cookie', value: details.requestHeaders[i].value })
            }
          }

          return { ...details, requestHeaders }
        }
      },
      { urls: ['<all_urls>'] },
      ['blocking', 'requestHeaders'],
    )
  }

  // Setup all message listeners
  setupApiMsgLstnrs()
  setupTabMsgLstnrs()
  void setupNoCookieSearch()
}
