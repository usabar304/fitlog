import { useRef, useState } from 'react'
import { Camera, Loader2, X, AlertCircle, Check, RotateCcw } from 'lucide-react'
import { compressImageToDataUrl } from '../lib/imageCompress'
import { createId, nowISO } from '../lib/db'
import { useAppStore } from '../store/useAppStore'
import type { MealType } from '../types'

interface ScanResult {
  name: string
  portion: string
  calories: number
  protein: number
}

interface FoodScannerProps {
  defaultMealType?: MealType
  targetDate?: string
  variant?: 'hero' | 'button' | 'compact'
  onSaved?: (name: string) => void
}

const MEAL_OPTIONS: { value: MealType; label: string }[] = [
  { value: 'breakfast', label: 'Sarapan' },
  { value: 'lunch', label: 'Makan Siang' },
  { value: 'dinner', label: 'Makan Malam' },
  { value: 'snack', label: 'Camilan' },
]

function guessCurrentMealType(): MealType {
  const hour = new Date().getHours()
  if (hour < 11) return 'breakfast'
  if (hour < 15) return 'lunch'
  if (hour < 18) return 'snack'
  return 'dinner'
}

export function FoodScanner({
  defaultMealType,
  targetDate,
  variant = 'button',
  onSaved,
}: FoodScannerProps) {
  const addMealLog = useAppStore((s) => s.addMealLog)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [modalOpen, setModalOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const [name, setName] = useState('')
  const [portion, setPortion] = useState('')
  const [calories, setCalories] = useState('')
  const [protein, setProtein] = useState('')
  const [mealType, setMealType] = useState<MealType>(
    defaultMealType ?? guessCurrentMealType()
  )

  const resetModal = () => {
    setModalOpen(false)
    setPreviewUrl(null)
    setLoading(false)
    setErrorMsg(null)
    setSaving(false)
    setName('')
    setPortion('')
    setCalories('')
    setProtein('')
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const openPicker = () => {
    setMealType(defaultMealType ?? guessCurrentMealType())
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setModalOpen(true)
    setLoading(true)
    setErrorMsg(null)
    setName('')
    setPortion('')
    setCalories('')
    setProtein('')

    try {
      const compressedDataUrl = await compressImageToDataUrl(file, 800, 0.7)
      setPreviewUrl(compressedDataUrl)

      if (!navigator.onLine) {
        setErrorMsg(
          'Anda sedang offline. Sambungkan ke internet untuk menggunakan Scan Foto AI, atau catat makanan secara manual.'
        )
        return
      }

      const res = await fetch('/api/scan-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: compressedDataUrl }),
      })

      const data = (await res.json().catch(() => null)) as
        | (Partial<ScanResult> & { error?: string })
        | null

      if (!res.ok || !data || data.error) {
        setErrorMsg(
          data?.error ||
            'Gagal menganalisis foto makanan. Coba foto ulang dengan pencahayaan yang jelas.'
        )
        return
      }

      setName(data.name ?? '')
      setPortion(data.portion ?? '1 porsi')
      setCalories(String(Math.round(Number(data.calories) || 0)))
      setProtein(String(Math.round(Number(data.protein) || 0)))
    } catch {
      setErrorMsg(
        'Gagal memproses foto makanan. Pastikan format gambar didukung dan koneksi stabil.'
      )
    } finally {
      setLoading(false)
      e.target.value = ''
    }
  }

  const handleSave = async () => {
    const trimmedName = name.trim()
    const calNum = Math.max(0, Math.round(parseFloat(calories) || 0))
    const protNum = Math.max(0, Math.round((parseFloat(protein) || 0) * 10) / 10)

    if (!trimmedName) {
      setErrorMsg('Nama makanan tidak boleh kosong.')
      return
    }

    setSaving(true)
    try {
      const ts = nowISO()
      const displayName = portion.trim()
        ? `${trimmedName} (${portion.trim()})`
        : trimmedName

      await addMealLog({
        id: createId(),
        user_id: null,
        created_at: ts,
        updated_at: ts,
        deleted_at: null,
        date: targetDate ?? new Date().toISOString().slice(0, 10),
        mealType,
        foodName: displayName,
        servings: 1,
        calories: calNum,
        protein: protNum,
        carbs: 0,
        fat: 0,
      })

      onSaved?.(trimmedName)
      resetModal()
    } finally {
      setSaving(false)
    }
  }

  const showForm = !loading && !errorMsg && previewUrl !== null

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Pilih atau ambil foto makanan"
      />

      {variant === 'hero' && (
        <button
          type="button"
          onClick={openPicker}
          className="p-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-neutral-950 font-bold text-sm flex flex-col items-start justify-between gap-2 shadow-lg shadow-emerald-500/20 transition-colors min-h-[88px] w-full text-left"
        >
          <Camera className="w-5 h-5" />
          <span>Scan Foto Makanan</span>
        </button>
      )}

      {variant === 'button' && (
        <button
          type="button"
          onClick={openPicker}
          className="w-full py-3.5 px-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-colors min-h-[48px]"
        >
          <Camera className="w-5 h-5" />
          <span>Scan Foto Makanan</span>
        </button>
      )}

      {variant === 'compact' && (
        <button
          type="button"
          onClick={openPicker}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold text-xs min-h-[40px]"
        >
          <Camera className="w-4 h-4" />
          <span>Scan Foto</span>
        </button>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Scan Foto Makanan AI"
        >
          <div className="w-full max-w-lg bg-white dark:bg-neutral-900 rounded-t-3xl sm:rounded-2xl border border-neutral-200 dark:border-neutral-800 max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <Camera className="w-4 h-4 text-emerald-500" />
                <h2 className="font-semibold text-sm">Scan Foto Makanan AI</h2>
              </div>
              <button
                type="button"
                onClick={resetModal}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-200"
                aria-label="Tutup"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-4 space-y-4">
              {previewUrl && (
                <div className="relative rounded-2xl overflow-hidden bg-neutral-950 border border-neutral-800 aspect-[4/3] max-h-56 w-full">
                  <img
                    src={previewUrl}
                    alt="Pratinjau foto makanan"
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              {loading && (
                <div className="py-6 flex flex-col items-center justify-center gap-3 text-center">
                  <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
                  <div>
                    <p className="text-sm font-semibold">
                      Menganalisis kalori &amp; protein...
                    </p>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      AI sedang mengenali makanan dan estimasi porsi Anda
                    </p>
                  </div>
                </div>
              )}

              {!loading && errorMsg && (
                <div className="space-y-3">
                  <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={openPicker}
                      className="flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-xs min-h-[44px]"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Foto Ulang</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg(null)
                        setPortion('1 porsi')
                      }}
                      className="py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 font-semibold text-xs min-h-[44px]"
                    >
                      Isi Manual
                    </button>
                  </div>
                </div>
              )}

              {showForm && (
                <div className="space-y-3">
                  <p className="text-[11px] text-neutral-500">
                    Periksa dan sesuaikan hasil estimasi AI sebelum menyimpan.
                  </p>

                  <div>
                    <label className="block text-xs text-neutral-400 mb-1">
                      Nama Makanan
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Contoh: Nasi putih + 2 telur dadar"
                      className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 mb-1">
                      Estimasi Porsi
                    </label>
                    <input
                      type="text"
                      value={portion}
                      onChange={(e) => setPortion(e.target.value)}
                      placeholder="Contoh: 1 centong nasi + 2 telur (~220g)"
                      className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-emerald-500 outline-none text-sm"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-neutral-400 mb-1">
                        Kalori (kkal)
                      </label>
                      <input
                        type="number"
                        inputMode="numeric"
                        min="0"
                        value={calories}
                        onChange={(e) => setCalories(e.target.value)}
                        placeholder="350"
                        className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-emerald-500 outline-none text-sm font-semibold tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-neutral-400 mb-1">
                        Protein (g)
                      </label>
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="0.5"
                        value={protein}
                        onChange={(e) => setProtein(e.target.value)}
                        placeholder="20"
                        className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-emerald-500 outline-none text-sm font-semibold tabular-nums"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs text-neutral-400 mb-1">
                      Waktu Makan
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {MEAL_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setMealType(opt.value)}
                          className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors min-h-[40px] ${
                            mealType === opt.value
                              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-400'
                              : 'bg-neutral-100 dark:bg-neutral-800 border-transparent text-neutral-400'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={openPicker}
                      className="px-3.5 py-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold min-h-[46px]"
                      aria-label="Foto ulang"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void handleSave()}
                      className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-neutral-950 font-bold text-sm min-h-[46px]"
                    >
                      <Check className="w-4 h-4" />
                      <span>{saving ? 'Menyimpan...' : 'Simpan ke Catatan'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
