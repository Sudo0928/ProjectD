import { z } from 'zod'
import { LOCALES } from '@/types/locale'
import type { Locale } from '@/types/locale'

export const displayNameSchema = z.object({
  displayName: z.string().min(1).max(50).trim(),
}).strict()

export const localeSchema = z.object({
  locale: z.enum(LOCALES as [Locale, ...Locale[]]),
}).strict()

export type DisplayNameInput = z.infer<typeof displayNameSchema>
export type LocaleInput = z.infer<typeof localeSchema>
