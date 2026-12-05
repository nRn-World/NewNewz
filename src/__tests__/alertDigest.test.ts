import { describe, expect, it } from 'vitest'
// @ts-expect-error Worker module is plain ESM JS
import worker from '../../worker/index.js'
import {
  ALERT_FREQS,
  type DigestStore,
  formatDigestLine,
  freqToMs,
  isFreshAlertItem,
  queueDigestItems,
  takeDueDigest,
} from '../alertDigest'

describe('alertDigest', () => {
  it('supports all requested frequencies with expected durations', () => {
    expect(ALERT_FREQS.map((f) => f.id)).toEqual([
      'instant',
      '1h',
      '3h',
      '5h',
      '10h',
      '1d',
      '2d',
      '3d',
      '1w',
      '2w',
      '1m',
    ])
    expect(freqToMs(undefined)).toBe(0)
    expect(freqToMs('instant')).toBe(0)
    expect(freqToMs('1h')).toBe(3600_000)
    expect(freqToMs('3h')).toBe(3 * 3600_000)
    expect(freqToMs('5h')).toBe(5 * 3600_000)
    expect(freqToMs('10h')).toBe(10 * 3600_000)
    expect(freqToMs('1d')).toBe(24 * 3600_000)
    expect(freqToMs('2d')).toBe(2 * 24 * 3600_000)
    expect(freqToMs('3d')).toBe(3 * 24 * 3600_000)
    expect(freqToMs('1w')).toBe(7 * 24 * 3600_000)
    expect(freqToMs('2w')).toBe(14 * 24 * 3600_000)
    expect(freqToMs('1m')).toBe(30 * 24 * 3600_000)
  })

  it('queues missed stories without firing until the chosen interval elapses', () => {
    const t0 = 1_700_000_000_000
    let store: DigestStore = {}

    store = queueDigestItems(
      store,
      'Stockholm',
      [
        { title: 'Nyhet ett', url: 'https://example.com/1' },
        { title: 'Nyhet två', url: 'https://example.com/2' },
      ],
      t0,
    )
    // Deduplicate same URL on subsequent polls
    store = queueDigestItems(
      store,
      'Stockholm',
      [
        { title: 'Nyhet två', url: 'https://example.com/2' },
        { title: 'Nyhet tre', url: 'https://example.com/3' },
      ],
      t0 + 60_000,
    )

    // Before 1 week has passed -> not due
    const early = takeDueDigest(store, 'Stockholm', '1w', t0 + 6 * 24 * 3600_000)
    expect(early.due).toEqual([])
    expect(early.next.Stockholm.items).toHaveLength(3)

    // After 1 week has passed -> due and cleared
    const onTime = takeDueDigest(store, 'Stockholm', '1w', t0 + 7 * 24 * 3600_000)
    expect(onTime.due).toHaveLength(3)
    expect(onTime.next.Stockholm.items).toEqual([])
    expect(onTime.next.Stockholm.lastAt).toBe(t0 + 7 * 24 * 3600_000)
  })

  it('formats all missed stories on a single line without newlines', () => {
    expect(formatDigestLine(['Enda nyheten\nmed radbrytning'])).toBe('Enda nyheten med radbrytning')

    const line = formatDigestLine(
      ['Brand i centrum', 'Ny busslinje öppnar', 'Skolan får nytt tak'],
      '3 missade nyheter att titta på:',
    )
    expect(line).toBe('3 missade nyheter att titta på: Brand i centrum · Ny busslinje öppnar · Skolan får nytt tak')
    expect(line).not.toContain('\n')

    const longLine = formatDigestLine(
      Array.from({ length: 20 }, (_, i) => `Lång nyhetsrubrik nummer ${i + 1} som tar plats`),
      '20 missade nyheter att titta på:',
      140,
    )
    expect(longLine.length).toBeLessThanOrEqual(140)
    expect(longLine).toMatch(/\(\+\d+\)$/)
  })

  it('rejects old rotating RSS stories and only alerts on genuinely newer news', () => {
    const now = 1_700_000_000_000
    const watermark = now - 2 * 3600_000 // latest seen story was 2h ago

    // 12h old & 14h old stories rotating into feed -> must NOT alert
    expect(isFreshAlertItem(now - 12 * 3600_000, watermark, 'instant', now)).toBe(false)
    expect(isFreshAlertItem(now - 14 * 3600_000, watermark, 'instant', now)).toBe(false)
    // Same timestamp as watermark -> must NOT alert
    expect(isFreshAlertItem(watermark, watermark, 'instant', now)).toBe(false)
    // Brand new story from 10 minutes ago -> MUST alert
    expect(isFreshAlertItem(now - 10 * 60_000, watermark, 'instant', now)).toBe(true)
    // 5-hour-old story even when watermark is 2 days ago -> too stale for instant alert
    expect(isFreshAlertItem(now - 5 * 3600_000, now - 48 * 3600_000, 'instant', now)).toBe(false)
  })

  it('worker /push/subscribe preserves alertFreq, pendingDigest, and lastDigestAt across updates', async () => {
    const kvData = new Map<string, string>()
    const mockKv = {
      async get(k: string, type?: string) {
        const v = kvData.get(k)
        if (v == null) return null
        return type === 'json' ? JSON.parse(v) : v
      },
      async put(k: string, v: string) {
        kvData.set(k, v)
      },
      async delete(k: string) {
        kvData.delete(k)
      },
      async list() {
        return { keys: [...kvData.keys()].map((name) => ({ name })) }
      },
    }

    const endpoint = 'https://fcm.googleapis.com/fcm/send/test-digest-sub-123'
    const makeReq = (alertFreq: string) =>
      new Request('https://newnewz-proxy.bynrnworld.workers.dev/push/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Origin: 'https://nrnworld.one' },
        body: JSON.stringify({
          subscription: { endpoint, keys: { p256dh: 'BTestKey123', auth: 'AuthSecret123' } },
          lang: 'sv',
          quiet: {},
          places: [
            {
              label: 'Stockholm, Sverige',
              hash: 'abc',
              cc: 'SE',
              parts: [{ level: 'city', name: 'Stockholm' }],
              alertFreq,
            },
          ],
        }),
      })

    const r1 = await worker.fetch(makeReq('1w'), { SUBS_KV: mockKv })
    expect(r1.status).toBe(200)
    const subKey = [...kvData.keys()][0]
    const saved1 = JSON.parse(kvData.get(subKey)!) as {
      places: { label: string; alertFreq?: string }[]
      pendingDigest?: Record<string, { title: string; url: string }[]>
      lastDigestAt?: Record<string, number>
    }
    expect(saved1.places[0].alertFreq).toBe('1w')

    // Simulate worker having queued missed stories
    saved1.pendingDigest = { 'Stockholm, Sverige': [{ title: 'Missad nyhet', url: 'https://example.com/1' }] }
    saved1.lastDigestAt = { 'Stockholm, Sverige': 1_700_000_000_000 }
    kvData.set(subKey, JSON.stringify(saved1))

    // Re-subscribe with same frequency -> pendingDigest & lastDigestAt must be preserved!
    const r2 = await worker.fetch(makeReq('1w'), { SUBS_KV: mockKv })
    expect(r2.status).toBe(200)
    const saved2 = JSON.parse(kvData.get(subKey)!) as typeof saved1
    expect(saved2.places[0].alertFreq).toBe('1w')
    expect(saved2.pendingDigest?.['Stockholm, Sverige']).toHaveLength(1)
    expect(saved2.lastDigestAt?.['Stockholm, Sverige']).toBe(1_700_000_000_000)

    // Switch back to instant -> pendingDigest cleared & alertFreq omitted
    const r3 = await worker.fetch(makeReq('instant'), { SUBS_KV: mockKv })
    expect(r3.status).toBe(200)
    const saved3 = JSON.parse(kvData.get(subKey)!) as typeof saved1
    expect(saved3.places[0].alertFreq).toBeUndefined()
    expect(saved3.pendingDigest).toBeUndefined()
  })
})
