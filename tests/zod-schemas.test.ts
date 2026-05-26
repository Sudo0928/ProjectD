import { describe, it, expect } from 'vitest'
import { groupCreateSchema, groupJoinSchema } from '@/schemas/group'
import { signUpSchema } from '@/schemas/auth'
import { voteSchema } from '@/schemas/vote'

describe('groupCreateSchema', () => {
  it('accepts valid input', () => {
    const r = groupCreateSchema.safeParse({ name: '우리 모임', timezone: 'Asia/Seoul' })
    expect(r.success).toBe(true)
  })
  it('rejects invalid timezone', () => {
    const r = groupCreateSchema.safeParse({ name: 'x', timezone: 'FAKE/Zone' })
    expect(r.success).toBe(false)
  })
  it('rejects extra fields (.strict)', () => {
    const r = groupCreateSchema.safeParse({ name: 'x', timezone: 'Asia/Seoul', extra: 'bad' })
    expect(r.success).toBe(false)
  })
  it('rejects short name', () => {
    const r = groupCreateSchema.safeParse({ name: 'x', timezone: 'Asia/Seoul' })
    expect(r.success).toBe(false)
  })
})

describe('signUpSchema', () => {
  it('requires displayName', () => {
    const r = signUpSchema.safeParse({ email: 'a@b.com', password: 'Pass1234!', displayName: '' })
    expect(r.success).toBe(false)
  })
  it('accepts valid signup', () => {
    const r = signUpSchema.safeParse({ email: 'a@b.com', password: 'Pass1234!', displayName: '홍길동' })
    expect(r.success).toBe(true)
  })
})

describe('voteSchema', () => {
  it('accepts yes', () => expect(voteSchema.safeParse({ value: 'yes' }).success).toBe(true))
  it('accepts no', () => expect(voteSchema.safeParse({ value: 'no' }).success).toBe(true))
  it('rejects invalid value', () => expect(voteSchema.safeParse({ value: 'maybe' }).success).toBe(false))
})
