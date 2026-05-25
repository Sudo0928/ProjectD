const { z } = require('zod')
const { LOCALES } = require('../types/locale')

const displayNameSchema = z.object({
  displayName: z.string().min(1).max(50).trim(),
}).strict()

const localeSchema = z.object({
  locale: z.enum(LOCALES),
}).strict()

module.exports = {
  displayNameSchema,
  localeSchema,
}
