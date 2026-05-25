import { z } from 'zod'

const IANA_TIMEZONES = Intl.supportedValuesOf('timeZone')

export const groupCreateSchema = z.object({
  name: z.string().min(2).max(30).trim(),
  timezone: z.string().refine(
    (timezone) => IANA_TIMEZONES.includes(timezone),
    { message: 'Invalid IANA timezone' }
  ),
}).strict()

export const groupJoinSchema = z.object({
  inviteCode: z.string().min(6).max(8).toUpperCase(),
}).strict()

export type GroupCreateInput = z.infer<typeof groupCreateSchema>
export type GroupJoinInput = z.infer<typeof groupJoinSchema>
