export type AlertFreq = 'instant' | '1h' | '3h' | '5h' | '10h' | '1d' | '2d' | '3d' | '1w' | '2w' | '1m'

export const ALERT_FREQS: ReadonlyArray<{ id: AlertFreq; ms: number }> = [
  { id: 'instant', ms: 0 },
  { id: '1h', ms: 1 * 3600_000 },
  { id: '3h', ms: 3 * 3600_000 },
  { id: '5h', ms: 5 * 3600_000 },
  { id: '10h', ms: 10 * 3600_000 },
  { id: '1d', ms: 24 * 3600_000 },
  { id: '2d', ms: 2 * 24 * 3600_000 },
  { id: '3d', ms: 3 * 24 * 3600_000 },
  { id: '1w', ms: 7 * 24 * 3600_000 },
  { id: '2w', ms: 14 * 24 * 3600_000 },
  { id: '1m', ms: 30 * 24 * 3600_000 },
]

const FREQ_MS_MAP = new Map<AlertFreq, number>(ALERT_FREQS.map((f) => [f.id, f.ms]))

export function isValidAlertFreq(v: unknown): v is AlertFreq {
  return typeof v === 'string' && FREQ_MS_MAP.has(v as AlertFreq)
}

export function freqToMs(freq?: AlertFreq): number {
  return freq ? (FREQ_MS_MAP.get(freq) ?? 0) : 0
}

const MIN_ALERT_AGE_MS = 3 * 3600_000

/**
 * Returns true only if an unseen article is genuinely newer than the newest article
 * previously seen for this favourite (watermarkMs) AND not stale.
 */
export function isFreshAlertItem(
  articleTsMs: number,
  watermarkMs: number,
  freq?: AlertFreq,
  nowMs = Date.now(),
): boolean {
  if (!Number.isFinite(articleTsMs) || articleTsMs <= 0) return false
  const maxAgeMs = Math.max(MIN_ALERT_AGE_MS, freqToMs(freq) + MIN_ALERT_AGE_MS)
  if (nowMs - articleTsMs > maxAgeMs) return false
  return articleTsMs > watermarkMs
}

export type DigestItem = {
  title: string
  url: string
  forum?: boolean
}

export type DigestEntry = {
  lastAt: number
  items: DigestItem[]
}

export type DigestStore = Record<string, DigestEntry>

const DIGEST_KEY = 'newnewz.digest'
const MAX_DIGEST_ITEMS = 50

export function loadDigestStore(): DigestStore {
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(DIGEST_KEY) ?? '{}')
    return raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as DigestStore) : {}
  } catch {
    return {}
  }
}

export function saveDigestStore(store: DigestStore): void {
  try {
    localStorage.setItem(DIGEST_KEY, JSON.stringify(store))
  } catch {
    /* private mode */
  }
}

export function queueDigestItems(store: DigestStore, key: string, incoming: DigestItem[], now = Date.now()): DigestStore {
  if (!incoming.length) return store
  const prev = store[key]
  const lastAt = prev && typeof prev.lastAt === 'number' ? prev.lastAt : now
  const existing = prev?.items ?? []
  const seen = new Set<string>()
  const merged: DigestItem[] = []
  for (const item of [...incoming, ...existing]) {
    if (!item.url || seen.has(item.url)) continue
    seen.add(item.url)
    merged.push(item)
    if (merged.length >= MAX_DIGEST_ITEMS) break
  }
  return { ...store, [key]: { lastAt, items: merged } }
}

export function takeDueDigest(
  store: DigestStore,
  key: string,
  freq?: AlertFreq,
  now = Date.now(),
): { due: DigestItem[]; next: DigestStore } {
  const intervalMs = freqToMs(freq)
  const entry = store[key]
  if (intervalMs <= 0 || !entry || !entry.items.length) {
    return { due: [], next: store }
  }
  if (now - entry.lastAt < intervalMs) {
    return { due: [], next: store }
  }
  return {
    due: entry.items,
    next: { ...store, [key]: { lastAt: now, items: [] } },
  }
}

/** Formats all missed headlines onto a single line separated by " · ". */
export function formatDigestLine(titles: string[], leadText?: string, maxLen = 420): string {
  const clean = titles.map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean)
  if (!clean.length) return leadText ?? ''
  if (clean.length === 1) return clean[0]

  const prefix = leadText ? `${leadText.trim()} ` : ''
  let line = prefix
  let shown = 0
  for (const t of clean) {
    const sep = shown === 0 ? '' : ' · '
    const candidate = `${line}${sep}${t}`
    if (shown > 0 && candidate.length > maxLen - 12) {
      const rest = clean.length - shown
      return `${line} (+${rest})`
    }
    line = candidate
    shown++
  }
  return line
}
