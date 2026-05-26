import { describe, it, expect } from 'vitest'
import { computeResult } from '@/lib/votes/computeResult'

describe('computeResult', () => {
  it('all yes → success', () => expect(computeResult(5, 0)).toBe('success'))
  it('majority yes → success', () => expect(computeResult(3, 1)).toBe('success'))
  it('all no → fail-lose', () => expect(computeResult(0, 5)).toBe('fail-lose'))
  it('majority no → fail-lose', () => expect(computeResult(1, 3)).toBe('fail-lose'))
  it('exact tie → fail-tie', () => expect(computeResult(2, 2)).toBe('fail-tie'))
  it('zero votes (0/0) → fail-tie', () => expect(computeResult(0, 0)).toBe('fail-tie'))
  it('single yes → success', () => expect(computeResult(1, 0)).toBe('success'))
  it('single no → fail-lose', () => expect(computeResult(0, 1)).toBe('fail-lose'))
})
