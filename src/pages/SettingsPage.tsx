import { useEffect, useRef, useState } from 'react'
import {
  Moon,
  Sun,
  Download,
  Upload,
  ShieldCheck,
  ChevronRight,
  Globe,
  Flame,
  Cloud,
  CloudOff,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { createId, getAllActive, nowISO, upsertEntity } from '../lib/db'
import { useTranslation } from '../lib/i18n'
import type { FoodItem, MealLog, NutritionGoal } from '../types'

interface BackupPayload {
  version: number
  exportedAt: string
  mealLogs?: MealLog[]
  foodItems?: FoodItem[]
  nutritionGoals?: NutritionGoal[]
}

export function SettingsPage() {
  const {
    settings,
    isPersisted,
    user,
    syncStatus,
    nutritionGoal,
    saveNutritionGoal,
    setTheme,
    setLanguage,
    refreshAll,
  } = useAppStore()
  const { t } = useTranslation()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [statusMsg, setStatusMsg] = useState<string | null>(null)
  const [targetCalInput, setTargetCalInput] = useState(
    String(nutritionGoal?.targetCalories ?? 2000)
  )
  const [targetProteinInput, setTargetProteinInput] = useState(
    String(nutritionGoal?.targetProtein ?? 140)
  )
  const [storageInfo, setStorageInfo] = useState<{
    usageMb: string
    quotaMb: string
  } | null>(null)

  useEffect(() => {
    setTargetCalInput(String(nutritionGoal?.targetCalories ?? 2000))
    setTargetProteinInput(String(nutritionGoal?.targetProtein ?? 140))
  }, [nutritionGoal])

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

  const handleSaveTargets = async () => {
    const cal = Math.max(800, Math.round(parseFloat(targetCalInput) || 2000))
    const prot = Math.max(20, Math.round(parseFloat(targetProteinInput) || 140))
    const ts = nowISO()

    await saveNutritionGoal({
      id: nutritionGoal?.id ?? createId(),
      user_id: nutritionGoal?.user_id ?? null,
      created_at: nutritionGoal?.created_at ?? ts,
      updated_at: ts,
      deleted_at: null,
      sex: nutritionGoal?.sex ?? 'male',
      age: nutritionGoal?.age ?? 25,
      heightCm: nutritionGoal?.heightCm ?? 170,
      weightKg: nutritionGoal?.weightKg ?? 70,
      activityLevel: nutritionGoal?.activityLevel ?? 'moderate',
      goalType: nutritionGoal?.goalType ?? 'maintain',
      targetCalories: cal,
      targetProtein: prot,
      targetCarbs: nutritionGoal?.targetCarbs ?? 200,
      targetFat: nutritionGoal?.targetFat ?? 60,
    })

    setStatusMsg(`Target disimpan: ${cal} kkal & ${prot}g protein per hari.`)
  }

  const handleExportJSON = async () => {
    const [mealLogs, foodItems, nutritionGoals] = await Promise.all([
      getAllActive<MealLog>('mealLogs'),
      getAllActive<FoodItem>('foodItems'),
      getAllActive<NutritionGoal>('nutritionGoals'),
    ])
    const payload: BackupPayload = {
      version: 2,
      exportedAt: new Date().toISOString(),
      mealLogs,
      foodItems,
      nutritionGoals,
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fitlog-nutrition-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    setStatusMsg('Backup JSON nutrisi berhasil diunduh.')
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
      if (!parsed || typeof parsed !== 'object') {
        setStatusMsg('Gagal: Format file backup JSON tidak valid.')
        return
      }
      if (Array.isArray(parsed.mealLogs)) {
        for (const m of parsed.mealLogs) {
          if (m?.id && m?.date) await upsertEntity('mealLogs', m)
        }
      }
      if (Array.isArray(parsed.foodItems)) {
        for (const f of parsed.foodItems) {
          if (f?.id && f?.name) await upsertEntity('foodItems', f)
        }
      }
      if (Array.isArray(parsed.nutritionGoals)) {
        for (const g of parsed.nutritionGoals) {
          if (g?.id) await upsertEntity('nutritionGoals', g)
        }
      }
      await refreshAll()
      setStatusMsg('Import data JSON berhasil!')
    } catch {
      setStatusMsg('Gagal: File JSON rusak atau tidak dapat dibaca.')
    } finally {
      e.target.value = ''
    }
  }

  const syncLabel = !user
    ? 'Mode Tamu (Lokal)'
    : syncStatus === 'offline'
      ? 'Offline'
      : syncStatus === 'syncing'
        ? 'Menyinkronkan...'
        : 'Synced'

  return (
    <div className="space-y-4 pb-24">
      <h1 className="text-xl font-bold">{t('settings_title')}</h1>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-400 font-medium">
          {statusMsg}
        </div>
      )}

      {/* Target Kalori & Protein */}
      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-emerald-500" />
          <h2 className="text-sm font-semibold">Target Harian</h2>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-neutral-500 mb-1">
              Target Kalori (kkal)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="800"
              value={targetCalInput}
              onChange={(e) => setTargetCalInput(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-semibold tabular-nums"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-500 mb-1">
              Target Protein (g)
            </label>
            <input
              type="number"
              inputMode="numeric"
              min="20"
              value={targetProteinInput}
              onChange={(e) => setTargetProteinInput(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-semibold tabular-nums"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={() => void handleSaveTargets()}
          className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-semibold text-sm min-h-[44px]"
        >
          Simpan Target
        </button>
      </div>

      {/* Sync & Preferences */}
      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800">
        <Link
          to="/account"
          className="flex items-center justify-between p-4 min-h-[56px]"
        >
          <div className="flex items-center gap-3">
            {user ? (
              syncStatus === 'offline' ? (
                <CloudOff className="w-5 h-5 text-amber-500" />
              ) : (
                <Cloud className="w-5 h-5 text-emerald-500" />
              )
            ) : (
              <ShieldCheck className="w-5 h-5 text-amber-500" />
            )}
            <div>
              <div className="text-sm font-medium">Status Akun &amp; Sync</div>
              <div className="text-xs text-neutral-500">
                {syncLabel}
                {user?.email ? ` · ${user.email}` : ''}
              </div>
            </div>
          </div>
          <ChevronRight className="w-4 h-4 text-neutral-400" />
        </Link>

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
      </div>

      {/* Backup */}
      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3">
        <h2 className="text-sm font-semibold">Backup &amp; Data Lokal</h2>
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
            onClick={() => void handleExportJSON()}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-semibold min-h-[44px]"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>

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
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-semibold min-h-[44px]"
          >
            <Upload className="w-4 h-4" />
            <span>Import JSON</span>
          </button>
        </div>
      </div>

      <div className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-2 text-xs">
        <h2 className="text-sm font-semibold">Status Sistem</h2>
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
          <strong>FitLog Calorie &amp; Protein Tracker</strong>
        </div>
      </div>
    </div>
  )
}
