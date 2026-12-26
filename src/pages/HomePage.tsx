import { useMemo, useState } from 'react'
import { Utensils, Flame, Beef, Trash2, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { useTranslation } from '../lib/i18n'
import { FoodScanner } from '../components/FoodScanner'
import type { MealType } from '../types'

const MEAL_SECTIONS: { type: MealType; label: string }[] = [
  { type: 'breakfast', label: 'Sarapan' },
  { type: 'lunch', label: 'Makan Siang' },
  { type: 'dinner', label: 'Makan Malam' },
  { type: 'snack', label: 'Camilan' },
]

export function HomePage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { mealLogs, nutritionGoal, deleteMealLog } = useAppStore()
  const [toast, setToast] = useState<string | null>(null)

  const today = new Date().toISOString().slice(0, 10)

  const todayLogs = useMemo(
    () => mealLogs.filter((m) => m.date === today),
    [mealLogs, today]
  )

  const todayTotals = useMemo(
    () =>
      todayLogs.reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
        }),
        { calories: 0, protein: 0 }
      ),
    [todayLogs]
  )

  const targetCal = nutritionGoal?.targetCalories ?? 2000
  const targetProtein = nutritionGoal?.targetProtein ?? 140
  const eatenCal = Math.round(todayTotals.calories)
  const eatenProtein = Math.round(todayTotals.protein)
  const remainingCal = targetCal - eatenCal
  const calPercent = Math.min(100, Math.max(0, (eatenCal / Math.max(1, targetCal)) * 100))
  const proteinPercent = Math.min(
    100,
    Math.max(0, (eatenProtein / Math.max(1, targetProtein)) * 100)
  )

  const showSavedToast = (foodName: string) => {
    setToast(`"${foodName}" ditambahkan ke catatan hari ini.`)
    setTimeout(() => setToast(null), 3000)
  }

  return (
    <div className="space-y-5 pb-24">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">FitLog</h1>
        <p className="text-xs text-neutral-500">{t('home_greeting')}</p>
      </div>

      {toast && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-400 font-medium">
          {toast}
        </div>
      )}

      {/* Hero Summary Card: Sisa Kalori & Progres Protein */}
      <div className="p-5 rounded-3xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span className="flex items-center gap-1.5 font-medium">
              <Flame className="w-4 h-4 text-emerald-500" />
              {t('home_remaining_cal')}
            </span>
            <span className="tabular-nums">
              {eatenCal} / {targetCal} kkal
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <div
              className={`text-4xl font-bold tabular-nums tracking-tight ${
                remainingCal < 0 ? 'text-rose-500' : 'text-emerald-500'
              }`}
            >
              {remainingCal >= 0 ? remainingCal : `+${Math.abs(remainingCal)}`}
              <span className="text-sm font-medium text-neutral-500 ml-1.5">
                {remainingCal >= 0 ? 'kkal lagi' : 'kkal berlebih'}
              </span>
            </div>
          </div>

          <div className="w-full h-3 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
            <div
              className={`h-full transition-all duration-300 ${
                remainingCal < 0 ? 'bg-rose-500' : 'bg-emerald-500'
              }`}
              style={{ width: `${calPercent}%` }}
            />
          </div>
        </div>

        <div className="pt-3 border-t border-neutral-100 dark:border-neutral-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="flex items-center gap-1.5 text-neutral-500 font-medium">
              <Beef className="w-4 h-4 text-blue-400" />
              {t('home_protein_today')}
            </span>
            <span className="font-semibold tabular-nums">
              {eatenProtein} / {targetProtein}g
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
            <div
              className="h-full bg-blue-500 transition-all duration-300"
              style={{ width: `${proteinPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-neutral-500">
            {eatenProtein >= targetProtein
              ? 'Target protein hari ini tercapai!'
              : `Kurang ${targetProtein - eatenProtein}g protein untuk mencapai target harian.`}
          </p>
        </div>
      </div>

      {/* Quick Actions: Scan Foto & Catat Manual */}
      <div className="grid grid-cols-2 gap-3">
        <FoodScanner
          variant="hero"
          targetDate={today}
          onSaved={showSavedToast}
        />

        <button
          type="button"
          onClick={() => navigate('/nutrition')}
          className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/50 font-bold text-sm flex flex-col items-start justify-between gap-2 transition-colors min-h-[88px] text-left"
        >
          <Utensils className="w-5 h-5 text-emerald-500" />
          <span>{t('home_log_meal')}</span>
        </button>
      </div>

      {/* Today's Meals per waktu makan */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">{t('home_meals_today')}</h2>
          <button
            type="button"
            onClick={() => navigate('/nutrition')}
            className="flex items-center gap-1 text-xs font-medium text-emerald-500"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah</span>
          </button>
        </div>

        {todayLogs.length === 0 ? (
          <div className="p-6 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-center space-y-2">
            <p className="text-xs text-neutral-500">{t('home_no_meals')}</p>
          </div>
        ) : (
          MEAL_SECTIONS.map(({ type, label }) => {
            const items = todayLogs.filter((l) => l.mealType === type)
            if (items.length === 0) return null
            const secCal = Math.round(
              items.reduce((s, i) => s + i.calories, 0)
            )
            const secProt = Math.round(
              items.reduce((s, i) => s + i.protein, 0)
            )

            return (
              <div
                key={type}
                className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold">{label}</h3>
                  <span className="text-xs text-neutral-500 tabular-nums">
                    {secCal} kkal · P {secProt}g
                  </span>
                </div>

                <div className="divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-medium truncate">
                          {item.foodName}
                        </div>
                        <div className="text-[11px] text-neutral-500 tabular-nums">
                          {Math.round(item.calories)} kkal · Protein{' '}
                          {Math.round(item.protein * 10) / 10}g
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void deleteMealLog(item.id)}
                        className="p-1.5 rounded-lg text-neutral-400 hover:text-rose-500 shrink-0"
                        aria-label={`Hapus ${item.foodName}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
