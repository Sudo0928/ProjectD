const { z } = require('zod')

const signUpSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  displayName: z.string().min(1).max(50).trim(),
}).strict()

const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
}).strict()

module.exports = {
  signUpSchema,
  signInSchema,
}
