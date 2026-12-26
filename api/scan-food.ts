import { analyzeFoodImageWithGemini } from '../server/scanFood'

interface VercelRequestLike {
  method?: string
  body?: unknown
  headers?: Record<string, string | string[] | undefined>
}

interface VercelResponseLike {
  status: (code: number) => VercelResponseLike
  json: (data: unknown) => void
  setHeader: (name: string, value: string) => void
}

export default async function handler(
  req: VercelRequestLike,
  res: VercelResponseLike
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Metode tidak didukung. Gunakan POST.' })
  }

  let imageData = ''

  if (req.body && typeof req.body === 'object') {
    const body = req.body as { image?: unknown; imageDataUrl?: unknown }
    if (typeof body.image === 'string') {
      imageData = body.image
    } else if (typeof body.imageDataUrl === 'string') {
      imageData = body.imageDataUrl
    }
  } else if (typeof req.body === 'string') {
    try {
      const parsed = JSON.parse(req.body) as { image?: unknown; imageDataUrl?: unknown }
      if (typeof parsed.image === 'string') imageData = parsed.image
      else if (typeof parsed.imageDataUrl === 'string') imageData = parsed.imageDataUrl
    } catch {
      return res.status(400).json({ error: 'Body JSON tidak valid.' })
    }
  }

  if (!imageData) {
    return res.status(400).json({ error: 'Gambar makanan tidak ditemukan dalam permintaan.' })
  }

  const result = await analyzeFoodImageWithGemini(
    imageData,
    process.env.GEMINI_API_KEY
  )

  if (!result.ok) {
    return res.status(result.status).json({ error: result.error })
  }

  return res.status(200).json(result.data)
}
