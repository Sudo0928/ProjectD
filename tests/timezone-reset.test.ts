import { describe, it, expect } from 'vitest'
import { formatInTimeZone } from 'date-fns-tz'

describe('timezone midnight detection', () => {
  it('detects midnight in Asia/Seoul', () => {
    // 2026-05-26 00:00 KST = 2026-05-25 15:00 UTC
    const utcMidnightKST = new Date('2026-05-25T15:00:00Z')
    const localTime = formatInTimeZone(utcMidnightKST, 'Asia/Seoul', 'HH:mm')
    expect(localTime).toBe('00:00')
  })
  it('detects midnight in America/New_York', () => {
    // 2026-05-26 00:00 EDT = 2026-05-26 04:00 UTC
    const utcMidnightNY = new Date('2026-05-26T04:00:00Z')
    const localTime = formatInTimeZone(utcMidnightNY, 'America/New_York', 'HH:mm')
    expect(localTime).toBe('00:00')
  })
  it('non-midnight returns different time', () => {
    const noon = new Date('2026-05-26T03:00:00Z')
    const localTime = formatInTimeZone(noon, 'Asia/Seoul', 'HH:mm')
    expect(localTime).not.toBe('00:00')
  })
})
