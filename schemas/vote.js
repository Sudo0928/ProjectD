const { z } = require('zod')

const voteSchema = z.object({
  value: z.enum(['yes', 'no']),
}).strict()

module.exports = {
  voteSchema,
}
