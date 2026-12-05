import { describe, expect, it } from 'vitest'
import {
  ALERT_FREQS,
  type DigestStore,
  formatDigestLine,
  freqToMs,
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
})
