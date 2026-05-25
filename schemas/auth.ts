import { z } from 'zod'

export const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  displayName: z.string().min(1).max(50).trim(),
}).strict()

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
}).strict()

export type SignUpInput = z.infer<typeof signUpSchema>
export type SignInInput = z.infer<typeof signInSchema>
