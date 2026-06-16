// Upload a file/blob to Cloudinary using the unsigned upload preset, with retries.
export async function uploadToCloudinary(file: File | Blob, folder = 'elsawy', attempt = 1): Promise<string> {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET
  if (!cloudName || !preset || cloudName === 'placeholder') {
    throw new Error('Cloudinary غير مُعدَّل')
  }

  const fd = new FormData()
  fd.append('file', file)
  fd.append('upload_preset', preset)
  fd.append('folder', folder)

  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: fd,
    })
    const data = await res.json()
    if (data.error) {
      if (attempt < 3) {
        await new Promise(r => setTimeout(r, 1000 * attempt))
        return uploadToCloudinary(file, folder, attempt + 1)
      }
      throw new Error(`فشل الرفع بعد ${attempt} محاولات: ${data.error.message}`)
    }
    return data.secure_url as string
  } catch (e) {
    if (attempt < 3) {
      await new Promise(r => setTimeout(r, 1000 * attempt))
      return uploadToCloudinary(file, folder, attempt + 1)
    }
    if (e instanceof Error && e.message.startsWith('فشل الرفع')) throw e
    throw new Error('فشل الاتصال بـ Cloudinary بعد 3 محاولات')
  }
}

// Insert a Cloudinary transformation segment (e.g. "f_auto,q_auto,w_1920") right after "/upload/".
// Returns the URL unchanged if it isn't a Cloudinary delivery URL.
export function cld(url: string | null | undefined, transform: string): string {
  if (!url) return ''
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url
  return url.replace('/upload/', `/upload/${transform}/`)
}
