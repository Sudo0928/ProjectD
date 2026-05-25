import imageCompression from 'browser-image-compression'

/**
 * Compress an image file to reduce file size.
 * Outputs JPEG with max 2MB / 1920px dimensions.
 */
export async function compressImage(file: File): Promise<Blob> {
  const options = {
    maxSizeMB: 2,
    maxWidthOrHeight: 1920,
    useWebWorker: true,
    fileType: 'image/jpeg' as const,
  }
  const compressed = await imageCompression(file, options)
  return compressed
}
