import { useMemo, useRef, useState } from 'react'
import {
  Ruler,
  Camera,
  HeartPulse,
  Trash2,
  ArrowLeft,
  Plus,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import { useAppStore } from '../store/useAppStore'
import { createId, nowISO } from '../lib/db'
import type { CardioType, PhotoAngle } from '../types'

const CARDIO_MET: Record<CardioType, { label: string; met: number }> = {
  running: { label: 'Lari', met: 9.8 },
  cycling: { label: 'Sepeda', met: 7.5 },
  walking: { label: 'Jalan Cepat', met: 4.3 },
  hiit: { label: 'HIIT', met: 11.0 },
  rowing: { label: 'Rowing', met: 7.0 },
  swimming: { label: 'Renang', met: 8.0 },
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const img = new Image()
      img.onload = () => {
        const maxW = 720
        const scale = Math.min(1, maxW / img.width)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(img.width * scale)
        canvas.height = Math.round(img.height * scale)
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          reject(new Error('Canvas context unavailable'))
          return
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
        resolve(canvas.toDataURL('image/jpeg', 0.7))
      }
      img.onerror = reject
      img.src = String(reader.result)
    }
    reader.onerror = reject
    reader.readAsDataURL(file)
  })
}

export function BodyPage() {
  const navigate = useNavigate()
  const {
    bodyMeasurements,
    progressPhotos,
    cardioSessions,
    nutritionGoal,
    addBodyMeasurement,
    deleteBodyMeasurement,
    addProgressPhoto,
    deleteProgressPhoto,
    addCardioSession,
    deleteCardioSession,
  } = useAppStore()

  const [tab, setTab] = useState<'measure' | 'photos' | 'cardio'>('measure')
  const today = new Date().toISOString().slice(0, 10)

  // Measurement state
  const [waist, setWaist] = useState('')
  const [chest, setChest] = useState('')
  const [arms, setArms] = useState('')
  const [thighs, setThighs] = useState('')

  // Photo state
  const fileRef = useRef<HTMLInputElement>(null)
  const [angle, setAngle] = useState<PhotoAngle>('front')
  const [compareBeforeId, setCompareBeforeId] = useState<string>('')
  const [compareAfterId, setCompareAfterId] = useState<string>('')

  // Cardio state
  const [cardioType, setCardioType] = useState<CardioType>('running')
  const [durationMin, setDurationMin] = useState('30')
  const [distanceKm, setDistanceKm] = useState('')

  const measureChartData = useMemo(
    () =>
      [...bodyMeasurements]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((m) => ({
          date: m.date.slice(5),
          waist: m.waistCm ?? undefined,
          chest: m.chestCm ?? undefined,
          arms: m.armsCm ?? undefined,
        })),
    [bodyMeasurements]
  )

  const handleAddMeasurement = async () => {
    const w = parseFloat(waist) || null
    const c = parseFloat(chest) || null
    const a = parseFloat(arms) || null
    const t = parseFloat(thighs) || null
    if (!w && !c && !a && !t) return
    const ts = nowISO()
    await addBodyMeasurement({
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      date: today,
      waistCm: w,
      chestCm: c,
      armsCm: a,
      thighsCm: t,
    })
    setWaist('')
    setChest('')
    setArms('')
    setThighs('')
  }

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    try {
      const dataUrl = await compressImageToDataUrl(file)
      const ts = nowISO()
      await addProgressPhoto({
        id: createId(),
        user_id: null,
        created_at: ts,
        updated_at: ts,
        deleted_at: null,
        date: today,
        angle,
        dataUrl,
      })
    } finally {
      e.target.value = ''
    }
  }

  const handleAddCardio = async () => {
    const mins = parseInt(durationMin, 10)
    if (Number.isNaN(mins) || mins <= 0) return
    const weightKg = nutritionGoal?.weightKg ?? 70
    const met = CARDIO_MET[cardioType].met
    const caloriesBurned = Math.round((met * 3.5 * weightKg * mins) / 200)
    const ts = nowISO()
    await addCardioSession({
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      date: today,
      type: cardioType,
      durationMinutes: mins,
      distanceKm: parseFloat(distanceKm) || null,
      caloriesBurned,
    })
    setDistanceKm('')
  }

  const beforePhoto =
    progressPhotos.find((p) => p.id === compareBeforeId) ??
    progressPhotos[progressPhotos.length - 1]
  const afterPhoto =
    progressPhotos.find((p) => p.id === compareAfterId) ?? progressPhotos[0]

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold">Tubuh, Foto & Cardio</h1>
      </div>

      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => setTab('measure')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
            tab === 'measure'
              ? 'bg-emerald-500 text-neutral-950'
              : 'text-neutral-500'
          }`}
        >
          <Ruler className="w-3.5 h-3.5" />
          <span>Ukuran</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('photos')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
            tab === 'photos'
              ? 'bg-emerald-500 text-neutral-950'
              : 'text-neutral-500'
          }`}
        >
          <Camera className="w-3.5 h-3.5" />
          <span>Foto</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('cardio')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
            tab === 'cardio'
              ? 'bg-emerald-500 text-neutral-950'
              : 'text-neutral-500'
          }`}
        >
          <HeartPulse className="w-3.5 h-3.5" />
          <span>Cardio</span>
        </button>
      </div>

      {tab === 'measure' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.1"
                value={waist}
                onChange={(e) => setWaist(e.target.value)}
                placeholder="Pinggang (cm)"
                className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
              />
              <input
                type="number"
                step="0.1"
                value={chest}
                onChange={(e) => setChest(e.target.value)}
                placeholder="Dada (cm)"
                className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
              />
              <input
                type="number"
                step="0.1"
                value={arms}
                onChange={(e) => setArms(e.target.value)}
                placeholder="Lengan (cm)"
                className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
              />
              <input
                type="number"
                step="0.1"
                value={thighs}
                onChange={(e) => setThighs(e.target.value)}
                placeholder="Paha (cm)"
                className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleAddMeasurement}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
            >
              Simpan Ukuran
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <h2 className="text-sm font-semibold mb-3">Grafik Ukuran (cm)</h2>
            {measureChartData.length === 0 ? (
              <p className="text-xs text-neutral-500 py-8 text-center">
                Belum ada data ukuran tubuh.
              </p>
            ) : (
              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={measureChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11 }} width={35} />
                    <Tooltip />
                    <Line type="monotone" dataKey="waist" name="Pinggang" stroke="#10b981" strokeWidth={2} />
                    <Line type="monotone" dataKey="chest" name="Dada" stroke="#3b82f6" strokeWidth={2} />
                    <Line type="monotone" dataKey="arms" name="Lengan" stroke="#f59e0b" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="space-y-2">
            {bodyMeasurements.map((m) => (
              <div
                key={m.id}
                className="p-3 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold">{m.date}</div>
                  <div className="text-neutral-500">
                    {m.waistCm ? `Pinggang ${m.waistCm}cm ` : ''}
                    {m.chestCm ? `· Dada ${m.chestCm}cm ` : ''}
                    {m.armsCm ? `· Lengan ${m.armsCm}cm` : ''}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteBodyMeasurement(m.id)}
                  className="p-1.5 text-neutral-400 hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'photos' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
            <div className="flex items-center gap-2">
              <select
                value={angle}
                onChange={(e) => setAngle(e.target.value as PhotoAngle)}
                className="px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-medium"
              >
                <option value="front">Tampak Depan</option>
                <option value="side">Tampak Samping</option>
                <option value="back">Tampak Belakang</option>
              </select>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handlePhotoUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-xs min-h-[44px]"
              >
                <Plus className="w-4 h-4" />
                <span>Ambil / Upload Foto</span>
              </button>
            </div>
            <p className="text-[11px] text-neutral-500">
              Foto dikompresi otomatis dan disimpan lokal di perangkat (privat).
            </p>
          </div>

          {progressPhotos.length >= 2 && beforePhoto && afterPhoto && (
            <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
              <h2 className="text-sm font-semibold">Perbandingan Sebelum & Sesudah</h2>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1.5">
                  <select
                    value={beforePhoto.id}
                    onChange={(e) => setCompareBeforeId(e.target.value)}
                    className="w-full px-2 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-[11px]"
                  >
                    {progressPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.date} ({p.angle})
                      </option>
                    ))}
                  </select>
                  <img
                    src={beforePhoto.dataUrl}
                    alt="Sebelum"
                    className="w-full h-44 object-cover rounded-xl"
                  />
                </div>
                <div className="space-y-1.5">
                  <select
                    value={afterPhoto.id}
                    onChange={(e) => setCompareAfterId(e.target.value)}
                    className="w-full px-2 py-1 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-[11px]"
                  >
                    {progressPhotos.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.date} ({p.angle})
                      </option>
                    ))}
                  </select>
                  <img
                    src={afterPhoto.dataUrl}
                    alt="Sesudah"
                    className="w-full h-44 object-cover rounded-xl"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            {progressPhotos.map((p) => (
              <div
                key={p.id}
                className="rounded-2xl overflow-hidden bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800"
              >
                <img
                  src={p.dataUrl}
                  alt={p.date}
                  className="w-full h-36 object-cover"
                />
                <div className="p-2 flex items-center justify-between text-xs">
                  <span className="text-neutral-500">
                    {p.date} · {p.angle}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteProgressPhoto(p.id)}
                    className="p-1 text-neutral-400 hover:text-red-500"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'cardio' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <select
                value={cardioType}
                onChange={(e) => setCardioType(e.target.value as CardioType)}
                className="px-2.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
              >
                {Object.entries(CARDIO_MET).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={durationMin}
                onChange={(e) => setDurationMin(e.target.value)}
                placeholder="Menit"
                className="px-2.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
              />
              <input
                type="number"
                step="0.1"
                value={distanceKm}
                onChange={(e) => setDistanceKm(e.target.value)}
                placeholder="Jarak (km)"
                className="px-2.5 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
              />
            </div>
            <button
              type="button"
              onClick={handleAddCardio}
              className="w-full py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
            >
              Catat Cardio
            </button>
          </div>

          <div className="space-y-2">
            {cardioSessions.map((c) => (
              <div
                key={c.id}
                className="p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-sm">
                    {CARDIO_MET[c.type].label} · {c.durationMinutes} menit
                  </div>
                  <div className="text-neutral-500">
                    {c.date}
                    {c.distanceKm ? ` · ${c.distanceKm} km` : ''} · ~
                    {c.caloriesBurned} kcal
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => deleteCardioSession(c.id)}
                  className="p-1.5 text-neutral-400 hover:text-red-500"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
