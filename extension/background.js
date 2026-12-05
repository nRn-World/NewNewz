const api = typeof browser !== 'undefined' ? browser : chrome
const ALARM_NAME = 'nnz_poll'
const BADGE_COLOR = '#c8321e'

function formatBadge(n) {
  if (!n || n <= 0) return ''
  return n > 99 ? '99+' : String(n)
}

async function applyBadge(count) {
  try {
    await api.action.setBadgeBackgroundColor({ color: BADGE_COLOR })
    if (api.action.setBadgeTextColor) {
      await api.action.setBadgeTextColor({ color: '#ffffff' })
    }
    await api.action.setBadgeText({ text: formatBadge(count) })
  } catch {
    // ignore unsupported badge API calls
  }
}

function countMapItems(map) {
  if (!map || typeof map !== 'object') return 0
  let total = 0
  for (const list of Object.values(map)) {
    if (Array.isArray(list)) total += list.length
  }
  return total
}

async function pollFavoritesInBackground() {
  try {
    const data = await api.storage.local.get(['nnz_favs', 'nnz_seen', 'nnz_seen_at', 'nnz_bg_fresh', 'nnz_badge'])
    const favs = data.nnz_favs
    if (!favs || !Array.isArray(favs.places) || favs.places.length === 0) {
      await applyBadge(0)
      return
    }
    const base = String(favs.workerUrl || 'https://newnewz-proxy.bynrnworld.workers.dev').replace(/\/+$/, '')
    const res = await fetch(`${base}/push/poll`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: favs.lang || 'sv', places: favs.places.slice(0, 25) }),
    })
    if (!res.ok) return
    const json = await res.json()
    const respPlaces = Array.isArray(json?.places) ? json.places : []

    const seen = (data.nnz_seen && typeof data.nnz_seen === 'object') ? { ...data.nnz_seen } : {}
    const seenAt = (data.nnz_seen_at && typeof data.nnz_seen_at === 'object') ? { ...data.nnz_seen_at } : {}
    const bgFresh = (data.nnz_bg_fresh && typeof data.nnz_bg_fresh === 'object') ? { ...data.nnz_bg_fresh } : {}
    const nowMs = Date.now()
    const maxAgeMs = 3 * 3600_000
    let changed = false

    for (const rp of respPlaces) {
      const lbl = rp?.label
      const items = Array.isArray(rp?.items) ? rp.items : []
      if (!lbl || !items.length) continue
      const prev = seen[lbl]
      const isSeed = !Array.isArray(prev)
      const prevSet = new Set(isSeed ? [] : prev)
      const newestTs = items.reduce((m, it) => Math.max(m, Number(it?.ts || 0)), 0)
      const prevWatermark = typeof seenAt[lbl] === 'number' ? seenAt[lbl] : newestTs
      const fresh = isSeed
        ? []
        : items.filter((it) => {
            if (!it?.url || prevSet.has(it.url)) return false
            const ts = Number(it.ts || 0)
            if (ts > 0) {
              if (nowMs - ts > maxAgeMs) return false
              if (prevWatermark > 0 && ts <= prevWatermark) return false
            }
            return true
          })

      const mergedSeen = [...new Set([...items.map((it) => it.url).filter(Boolean), ...(isSeed ? [] : prev)])].slice(0, 250)
      seen[lbl] = mergedSeen
      if (newestTs > 0) seenAt[lbl] = Math.max(prevWatermark, newestTs)
      changed = true

      if (fresh.length) {
        const cur = Array.isArray(bgFresh[lbl]) ? bgFresh[lbl] : []
        const seenUrls = new Set()
        const merged = []
        for (const it of [...fresh, ...cur]) {
          if (!it?.url || seenUrls.has(it.url)) continue
          seenUrls.add(it.url)
          merged.push({ title: it.title, url: it.url, kind: it.kind || 'news' })
          if (merged.length >= 50) break
        }
        bgFresh[lbl] = merged
      }
    }

    if (changed) {
      const total = Math.max(Number(data.nnz_badge || 0), countMapItems(bgFresh))
      await api.storage.local.set({ nnz_seen: seen, nnz_seen_at: seenAt, nnz_bg_fresh: bgFresh, nnz_badge: total })
      await applyBadge(total)
    }
  } catch {
    // transient network error; retry on next alarm
  }
}

function ensureAlarm() {
  try {
    api.alarms.create(ALARM_NAME, { periodInMinutes: 5 })
  } catch {
    // ignore
  }
}

api.runtime.onInstalled.addListener(() => {
  ensureAlarm()
  void api.storage.local.get(['nnz_badge']).then((d) => applyBadge(Number(d?.nnz_badge || 0))).catch(() => {})
})

api.runtime.onStartup.addListener(() => {
  ensureAlarm()
  void api.storage.local.get(['nnz_badge']).then((d) => applyBadge(Number(d?.nnz_badge || 0))).catch(() => {})
  void pollFavoritesInBackground()
})

api.alarms.onAlarm.addListener((alarm) => {
  if (alarm?.name === ALARM_NAME) {
    void pollFavoritesInBackground()
  }
})

api.runtime.onMessage.addListener((msg) => {
  if (!msg || typeof msg !== 'object') return
  if (msg.type === 'SET_BADGE') {
    void applyBadge(Number(msg.count || 0))
  } else if (msg.type === 'SYNC_FAVS') {
    ensureAlarm()
  } else if (msg.type === 'CLEAR_PLACE' && msg.key) {
    void api.storage.local.get(['nnz_bg_fresh']).then(async (d) => {
      const bgFresh = (d?.nnz_bg_fresh && typeof d.nnz_bg_fresh === 'object') ? { ...d.nnz_bg_fresh } : {}
      delete bgFresh[msg.key]
      await api.storage.local.set({ nnz_bg_fresh: bgFresh })
    }).catch(() => {})
  }
})

api.action.onClicked.addListener(async () => {
  const url = api.runtime.getURL('index.html')
  try {
    const tabs = await api.tabs.query({ url: `${url}*` })
    if (tabs && tabs.length > 0 && tabs[0].id != null) {
      await api.tabs.update(tabs[0].id, { active: true })
      if (tabs[0].windowId != null) {
        await api.windows.update(tabs[0].windowId, { focused: true })
      }
      return
    }
  } catch {
    // open a new tab directly
  }
  await api.tabs.create({ url })
})
