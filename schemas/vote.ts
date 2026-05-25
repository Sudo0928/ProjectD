import { z } from 'zod'

export const voteSchema = z.object({
  value: z.enum(['yes', 'no']),
}).strict()

export type VoteInput = z.infer<typeof voteSchema>
