import { type Article, type Place, alertCc, getWorkerUrl, label } from './lib'
import { encodePlace } from './urlState'

type ExtStorageArea = {
  get: (keys: string[]) => Promise<Record<string, unknown>>
  set: (items: Record<string, unknown>) => Promise<void>
}

type ExtRuntime = {
  id?: string
  sendMessage?: (msg: Record<string, unknown>) => Promise<unknown>
}

type ExtApi = {
  runtime?: ExtRuntime
  storage?: { local?: ExtStorageArea }
}

function getExtApi(): ExtApi | null {
  if (typeof window === 'undefined') return null
  const g = globalThis as unknown as { browser?: ExtApi; chrome?: ExtApi }
  const api = g.browser?.runtime?.id ? g.browser : g.chrome?.runtime?.id ? g.chrome : null
  return api?.storage?.local ? api : null
}

export function isBrowserExtension(): boolean {
  return getExtApi() !== null
}

export function syncExtensionFavorites(favs: Place[], lang: string): void {
  const api = getExtApi()
  if (!api?.storage?.local) return
  const payload = {
    lang,
    workerUrl: getWorkerUrl() || 'https://newnewz-proxy.bynrnworld.workers.dev',
    places: favs.slice(0, 25).map((f) => ({
      label: label(f),
      hash: encodePlace(f, 0),
      cc: alertCc(f),
      parts: f.parts,
      cat: f.cat,
      alert: f.alert,
      alertNews: f.alertNews !== false,
      alertForum: f.alertForum !== false,
      alertFreq: f.alertFreq || 'instant',
    })),
  }
  void api.storage.local.set({ nnz_favs: payload }).catch(() => {})
  void api.runtime?.sendMessage?.({ type: 'SYNC_FAVS' }).catch(() => {})
}

export function syncExtensionBadge(totalUnread: number, seenMap?: Record<string, string[]>): void {
  const api = getExtApi()
  if (!api?.storage?.local) return
  const updates: Record<string, unknown> = { nnz_badge: totalUnread }
  if (seenMap) updates.nnz_seen = seenMap
  if (totalUnread === 0) updates.nnz_bg_fresh = {}
  void api.storage.local.set(updates).catch(() => {})
  void api.runtime?.sendMessage?.({ type: 'SET_BADGE', count: totalUnread }).catch(() => {})
}

export function clearExtensionPlaceUnread(placeKey: string): void {
  const api = getExtApi()
  if (!api?.runtime?.sendMessage) return
  void api.runtime.sendMessage({ type: 'CLEAR_PLACE', key: placeKey }).catch(() => {})
}

export type BgFreshItem = { title: string; url: string; kind?: string }

export async function consumeExtensionBgFresh(): Promise<Record<string, Article[]>> {
  const api = getExtApi()
  if (!api?.storage?.local) return {}
  try {
    const data = await api.storage.local.get(['nnz_bg_fresh'])
    const raw = data.nnz_bg_fresh as Record<string, BgFreshItem[]> | undefined
    if (!raw || typeof raw !== 'object') return {}
    const out: Record<string, Article[]> = {}
    const now = new Date()
    for (const [k, items] of Object.entries(raw)) {
      if (!Array.isArray(items) || !items.length) continue
      out[k] = items.map((it) => ({
        title: it.title,
        orig: it.title,
        url: it.url,
        source: it.kind === 'forum' ? 'Forum' : 'News',
        date: now,
        forum: it.kind === 'forum',
      }))
    }
    if (Object.keys(out).length > 0) {
      await api.storage.local.set({ nnz_bg_fresh: {} })
    }
    return out
  } catch {
    return {}
  }
}
