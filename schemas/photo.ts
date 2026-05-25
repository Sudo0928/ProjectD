import { z } from 'zod'

export const photoUploadSchema = z.object({
  caption: z.string().max(200).trim().optional(),
}).strict()

export type PhotoUploadInput = z.infer<typeof photoUploadSchema>
