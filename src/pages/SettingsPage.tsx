import { useEffect, useRef, useState } from 'react'
import {
  Moon,
  Sun,
  Download,
  Upload,
  MapPin,
  ShieldCheck,
  ChevronRight,
  Disc,
  Globe,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { getAllActive, upsertEntity } from '../lib/db'
import { PlateCalculatorModal } from '../components/PlateCalculatorModal'
import { useTranslation } from '../lib/i18n'
import type { Exercise, GymProfile, Routine, WorkoutSession } from '../types'

interface BackupPayload {
  version: number
  exportedAt: string
  gymProfiles: GymProfile[]
  exercises: Exercise[]
  routines: Routine[]
  workoutSessions: WorkoutSession[]
}

export function SettingsPage() {
  const { settings, isPersisted, setTheme, setUnit, setLanguage, refreshAll } =
    useAppStore()
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [plateCalcOpen, setPlateCalcOpen] = useState(false)
  const [storageInfo, setStorageInfo] = useState<{
    usageMb: string
    quotaMb: string
  } | null>(null)

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          const usageMb = ((est.usage ?? 0) / (1024 * 1024)).toFixed(2)
          const quotaMb = ((est.quota ?? 0) / (1024 * 1024)).toFixed(0)
          setStorageInfo({ usageMb, quotaMb })
        })
        .catch(() => {})
    }
  }, [])

  const handleExportJSON = async () => {
    const [gymProfiles, exercises, routines, workoutSessions] =
      await Promise.all([
        getAllActive<GymProfile>('gymProfiles'),
        getAllActive<Exercise>('exercises'),
        getAllActive<Routine>('routines'),
        getAllActive<WorkoutSession>('workoutSessions'),
      ])
    const payload: BackupPayload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      gymProfiles,
      exercises,
      routines,
      workoutSessions,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fitlog-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    try {
      localStorage.setItem('fitlog-last-backup-at', new Date().toISOString())
    } catch {
      // ignore
    }
    setStatusMsg('Backup JSON berhasil diunduh.')
  }

  const handleExportCSV = async () => {
    const sessions = await getAllActive<WorkoutSession>('workoutSessions')
    const exercises = await getAllActive<Exercise>('exercises')
    const exMap = new Map(exercises.map((e) => [e.id, e.name]))

    const rows = ['Date,Workout,Exercise,Set,Type,WeightKg,Reps,RPE,Completed']
    for (const s of sessions) {
      if (s.status !== 'completed') continue
      for (const ex of s.exercises) {
        const exName = (exMap.get(ex.exerciseId) ?? ex.exerciseId).replace(
          /"/g,
          '""'
        )
        const sName = s.name.replace(/"/g, '""')
        for (const st of ex.sets) {
          rows.push(
            `${s.startedAt},"${sName}","${exName}",${st.setNumber},${st.type},${st.weight},${st.reps},${st.rpe ?? ''},${st.completed}`
          )
        }
      }
    }
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fitlog-workouts-${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
    URL.revokeObjectURL(url)
    setStatusMsg('Export CSV berhasil diunduh.')
  }

  const handleImportJSON = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    if (file.size > 10 * 1024 * 1024) {
      setStatusMsg('Gagal: Ukuran file maksimal 10MB.')
      return
    }
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as Partial<BackupPayload>
      if (
        !parsed ||
        typeof parsed !== 'object' ||
        !Array.isArray(parsed.gymProfiles) ||
        !Array.isArray(parsed.exercises) ||
        !Array.isArray(parsed.routines) ||
        !Array.isArray(parsed.workoutSessions)
      ) {
        setStatusMsg('Gagal: Format file backup JSON tidak valid.')
        return
      }

      for (const g of parsed.gymProfiles) {
        if (g?.id && g?.name) await upsertEntity('gymProfiles', g)
      }
      for (const ex of parsed.exercises) {
        if (ex?.id && ex?.name) await upsertEntity('exercises', ex)
      }
      for (const r of parsed.routines) {
        if (r?.id && r?.name) await upsertEntity('routines', r)
      }
      for (const s of parsed.workoutSessions) {
        if (s?.id && s?.startedAt) await upsertEntity('workoutSessions', s)
      }

      await refreshAll()
      setStatusMsg('Import data JSON berhasil!')
    } catch {
      setStatusMsg('Gagal: File JSON rusak atau tidak dapat dibaca.')
    } finally {
      e.target.value = ''
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <h1 className="text-xl font-bold">{t('settings_title')}</h1>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-500 font-medium">
          {statusMsg}
        </div>
      )}

      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800">
        <Link
          to="/account"
          className="flex items-center justify-between p-4 min-h-[52px]"
        >
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-emerald-500" />
            <div>
              <div className="text-sm font-medium">Akun & Cloud Sync</div>
              <div className="text-xs text-neutral-500">
                Magic Link, Google Sign-In, status sinkronisasi
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </Link>

        <Link
          to="/gyms"
          className="flex items-center justify-between p-4 min-h-[52px]"
        >
          <div className="flex items-center gap-3">
            <MapPin className="w-5 h-5 text-emerald-500" />
            <div>
              <div className="text-sm font-medium">Profil Gym & Peralatan</div>
              <div className="text-xs text-neutral-500">
                Home Gym, komersial, dumbbell custom
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </Link>

        <button
          type="button"
          onClick={() => setPlateCalcOpen(true)}
          className="w-full flex items-center justify-between p-4 min-h-[52px] text-left"
        >
          <div className="flex items-center gap-3">
            <Disc className="w-5 h-5 text-emerald-500" />
            <div>
              <div className="text-sm font-medium">
                {t('settings_plate_calc')}
              </div>
              <div className="text-xs text-neutral-500">
                Hitung kombinasi piring barbel per sisi
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </button>

        <div className="flex items-center justify-between p-4 min-h-[52px]">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-emerald-500" />
            <div className="text-sm font-medium">{t('settings_language')}</div>
          </div>
          <div className="flex rounded-xl bg-neutral-100 dark:bg-neutral-800 p-1">
            <button
              type="button"
              onClick={() => setLanguage('id')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                settings.language === 'id'
                  ? 'bg-emerald-500 text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                settings.language === 'en'
                  ? 'bg-emerald-500 text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between p-4 min-h-[52px]">
          <div className="flex items-center gap-3">
            {settings.theme === 'dark' ? (
              <Moon className="w-5 h-5 text-emerald-500" />
            ) : (
              <Sun className="w-5 h-5 text-amber-500" />
            )}
            <div className="text-sm font-medium">Tema Tampilan</div>
          </div>
          <div className="flex rounded-xl bg-neutral-100 dark:bg-neutral-800 p-1">
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                settings.theme === 'dark'
                  ? 'bg-emerald-500 text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              Gelap
            </button>
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                settings.theme === 'light'
                  ? 'bg-emerald-500 text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              Terang
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPlateCalcOpen(true)}
          className="w-full flex items-center justify-between p-4 min-h-[52px] text-left"
        >
          <div className="flex items-center gap-3">
            <Disc className="w-5 h-5 text-emerald-500" />
            <div>
              <div className="text-sm font-medium">
                {t('settings_plate_calc')}
              </div>
              <div className="text-xs text-neutral-500">
                Hitung kombinasi piring barbel per sisi
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </button>

        <div className="flex items-center justify-between p-4 min-h-[52px]">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-emerald-500" />
            <div className="text-sm font-medium">{t('settings_language')}</div>
          </div>
          <div className="flex rounded-xl bg-neutral-100 dark:bg-neutral-800 p-1">
            <button
              type="button"
              onClick={() => setLanguage('id')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                settings.language === 'id'
                  ? 'bg-emerald-500 text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              ID
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                settings.language === 'en'
                  ? 'bg-emerald-500 text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between p-4 min-h-[52px]">
          <div className="text-sm font-medium">Satuan Berat</div>
          <div className="flex rounded-xl bg-neutral-100 dark:bg-neutral-800 p-1">
            <button
              type="button"
              onClick={() => setUnit('kg')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                settings.unit === 'kg'
                  ? 'bg-emerald-500 text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              kg
            </button>
            <button
              type="button"
              onClick={() => setUnit('lb')}
              className={`px-3 py-1 rounded-lg text-xs font-medium ${
                settings.unit === 'lb'
                  ? 'bg-emerald-500 text-neutral-950'
                  : 'text-neutral-500'
              }`}
            >
              lb
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
        <h2 className="text-sm font-semibold">Backup & Data Lokal</h2>
        <div className="flex items-center gap-2 text-xs text-neutral-500">
          <ShieldCheck
            className={`w-4 h-4 ${
              isPersisted ? 'text-emerald-500' : 'text-amber-500'
            }`}
          />
          <span>
            Persistent Storage:{' '}
            {isPersisted ? 'Aktif (Dilindungi)' : 'Standar Browser'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={handleExportJSON}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            onClick={handleExportCSV}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={handleImportJSON}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold min-h-[44px]"
        >
          <Upload className="w-4 h-4" />
          <span>Import Backup JSON</span>
        </button>
      </div>

      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-2 text-xs">
        <h2 className="text-sm font-semibold">Tentang / Status Sistem</h2>
        <div className="flex justify-between text-neutral-500">
          <span>Status Koneksi</span>
          <strong className={navigator.onLine ? 'text-emerald-500' : 'text-amber-500'}>
            {navigator.onLine ? 'Online' : 'Offline'}
          </strong>
        </div>
        {storageInfo && (
          <div className="flex justify-between text-neutral-500">
            <span>Penyimpanan Lokal</span>
            <strong>
              {storageInfo.usageMb} MB / {storageInfo.quotaMb} MB
            </strong>
          </div>
        )}
        <div className="flex justify-between text-neutral-500">
          <span>Versi Aplikasi</span>
          <strong>FitLog v3.0 (Local-First PWA)</strong>
        </div>
      </div>

      <PlateCalculatorModal
        isOpen={plateCalcOpen}
        onClose={() => setPlateCalcOpen(false)}
      />
    </div>
  )
}
