import { describe, it, expect } from 'vitest'
import { getFallbackTheme, POOL } from '@/lib/themes/fallback'

describe('getFallbackTheme', () => {
  it('returns all 4 languages', () => {
    const t = getFallbackTheme('2026-05-25')
    expect(t.ko).toBeTruthy()
    expect(t.en).toBeTruthy()
    expect(t.ja).toBeTruthy()
    expect(t['zh-CN']).toBeTruthy()
  })
  it('is deterministic (same date → same result)', () => {
    const a = getFallbackTheme('2026-05-25')
    const b = getFallbackTheme('2026-05-25')
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
  })
  it('different dates → different results (mostly)', () => {
    const a = getFallbackTheme('2026-05-25')
    const b = getFallbackTheme('2026-05-26')
    // Not guaranteed but very likely with 20 items
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b))
  })
  it('pool has 20 items per language', () => {
    expect(POOL.ko.length).toBe(20)
    expect(POOL.en.length).toBe(20)
    expect(POOL.ja.length).toBe(20)
    expect(POOL['zh-CN'].length).toBe(20)
  })
})
