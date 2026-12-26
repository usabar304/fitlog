/**
 * Compress and resize an image file in the browser using Canvas.
 * Default: maxWidth 800px, JPEG quality 0.7 to keep uploads fast and light.
 */
export async function compressImageToDataUrl(
  file: File,
  maxWidth = 800,
  quality = 0.7
): Promise<string> {
  const objectUrl = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Gagal memuat gambar.'))
      el.src = objectUrl
    })

    const scale = img.width > maxWidth ? maxWidth / img.width : 1
    const targetWidth = Math.max(1, Math.round(img.width * scale))
    const targetHeight = Math.max(1, Math.round(img.height * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetWidth
    canvas.height = targetHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      throw new Error('Browser tidak mendukung kompresi gambar.')
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
    return canvas.toDataURL('image/jpeg', quality)
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}
