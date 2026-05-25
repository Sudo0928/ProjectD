const { z } = require('zod')

const photoUploadSchema = z.object({
  caption: z.string().max(200).trim().optional(),
}).strict()

module.exports = {
  photoUploadSchema,
}
