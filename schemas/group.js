const { z } = require('zod')

const IANA_TIMEZONES = Intl.supportedValuesOf('timeZone')

const groupCreateSchema = z.object({
  name: z.string().min(2).max(30).trim(),
  timezone: z.string().refine(
    (timezone) => IANA_TIMEZONES.includes(timezone),
    { message: 'Invalid IANA timezone' }
  ),
}).strict()

const groupJoinSchema = z.object({
  inviteCode: z.string().min(6).max(8).toUpperCase(),
}).strict()

module.exports = {
  groupCreateSchema,
  groupJoinSchema,
}
