export interface ScannedFoodResult {
  name: string
  portion: string
  calories: number
  protein: number
}

const SCAN_PROMPT = `Kamu adalah ahli gizi Indonesia. Analisis foto makanan ini dan kenali jenis makanannya, terutama makanan Indonesia seperti nasi putih, nasi merah, telur rebus/goreng/dadar, tahu, tempe, dada ayam, paha ayam, ikan, sayur, lauk rumahan, mi, soto, gado-gado, dan lainnya.

Kembalikan HANYA JSON murni tanpa markdown, tanpa code block, tanpa penjelasan tambahan, dengan format persis:
{
  "name": "Nama makanan yang terdeteksi",
  "portion": "Estimasi porsi, misal: 1 centong nasi + 2 telur (~220g)",
  "calories": 350,
  "protein": 20
}

Aturan:
- "calories" adalah angka bulat estimasi total kalori (kkal).
- "protein" adalah angka bulat estimasi total protein (gram).
- Jika gambar BUKAN makanan/minuman atau tidak jelas sehingga tidak bisa diestimasi, kembalikan JSON murni:
{
  "error": "Gambar tidak terlihat seperti makanan. Coba foto ulang makanan dengan pencahayaan yang jelas."
}`

function extractBase64AndMime(dataUrl: string): { mimeType: string; data: string } | null {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/)
  if (match) {
    return { mimeType: match[1], data: match[2] }
  }
  // If raw base64 string without prefix
  if (/^[A-Za-z0-9+/=\s]+$/.test(dataUrl) && dataUrl.length > 100) {
    return { mimeType: 'image/jpeg', data: dataUrl.replace(/\s+/g, '') }
  }
  return null
}

function parseJsonLoose(rawText: string): Record<string, unknown> | null {
  const cleaned = rawText
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim()

  try {
    return JSON.parse(cleaned) as Record<string, unknown>
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1)) as Record<string, unknown>
      } catch {
        return null
      }
    }
    return null
  }
}

export async function analyzeFoodImageWithGemini(
  imageInput: string,
  apiKey: string | undefined
): Promise<{ ok: true; data: ScannedFoodResult } | { ok: false; status: number; error: string }> {
  if (!apiKey) {
    return {
      ok: false,
      status: 500,
      error: 'GEMINI_API_KEY belum dikonfigurasi di server. Tambahkan ke .env.local atau environment variable hosting.',
    }
  }

  const parsedImg = extractBase64AndMime(imageInput)
  if (!parsedImg) {
    return {
      ok: false,
      status: 400,
      error: 'Format gambar tidak valid. Pilih foto makanan (JPEG/PNG/WebP).',
    }
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: SCAN_PROMPT },
              {
                inline_data: {
                  mime_type: parsedImg.mimeType,
                  data: parsedImg.data,
                },
              },
            ],
          },
        ],
        generationConfig: {
          temperature: 0.2,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!response.ok) {
      const errBody = await response.text().catch(() => '')
      console.error('Gemini API error:', response.status, errBody.slice(0, 300))
      return {
        ok: false,
        status: 502,
        error: 'Layanan AI sedang sibuk atau gagal merespons. Coba lagi sebentar atau catat manual.',
      }
    }

    const json = (await response.json()) as {
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>
        }
      }>
    }

    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text ?? ''
    if (!rawText) {
      return {
        ok: false,
        status: 422,
        error: 'AI tidak berhasil membaca foto ini. Pastikan foto makanan cukup terang dan jelas.',
      }
    }

    const parsed = parseJsonLoose(rawText)
    if (!parsed) {
      return {
        ok: false,
        status: 422,
        error: 'Hasil analisis AI tidak dapat dibaca. Coba ulangi foto makanan Anda.',
      }
    }

    if (typeof parsed.error === 'string' && parsed.error.trim()) {
      return {
        ok: false,
        status: 422,
        error: parsed.error.trim(),
      }
    }

    const name = typeof parsed.name === 'string' ? parsed.name.trim() : ''
    const portion =
      typeof parsed.portion === 'string' && parsed.portion.trim()
        ? parsed.portion.trim()
        : '1 porsi'
    const calories = Math.max(0, Math.round(Number(parsed.calories) || 0))
    const protein = Math.max(0, Math.round(Number(parsed.protein) || 0))

    if (!name || (calories === 0 && protein === 0)) {
      return {
        ok: false,
        status: 422,
        error: 'Gambar tidak terdeteksi sebagai makanan yang jelas. Coba foto ulang dari atas atau lebih dekat.',
      }
    }

    return {
      ok: true,
      data: { name, portion, calories, protein },
    }
  } catch (err) {
    console.error('Scan food request failed:', err)
    return {
      ok: false,
      status: 500,
      error: 'Gagal memproses foto makanan. Periksa koneksi internet Anda lalu coba lagi.',
    }
  }
}
