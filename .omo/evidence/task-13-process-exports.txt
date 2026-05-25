import { compressImage } from './compress'
import { stripExif } from './stripExif'

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5MB

export class FileTooLargeError extends Error {
  constructor() {
    super('File is too large. Maximum size is 5MB.')
    this.name = 'FileTooLargeError'
  }
}

/**
 * Full image processing pipeline for upload:
 * 1. Pre-validate size (5MB limit)
 * 2. Compress via browser-image-compression
 * 3. Strip EXIF/GPS metadata via canvas re-encode
 */
export async function processForUpload(file: File): Promise<Blob> {
  // 1. Pre-validate size
  if (file.size > MAX_FILE_SIZE_BYTES) {
    throw new FileTooLargeError()
  }

  // 2. Compress
  const compressed = await compressImage(file)

  // 3. Strip EXIF via canvas re-encode
  const stripped = await stripExif(compressed)

  return stripped
}
