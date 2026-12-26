import { useMemo, useState } from 'react'
import { Calendar, ChevronDown, ChevronUp, Trash2 } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import type { MealLog, MealType } from '../types'

const MEAL_LABEL: Record<MealType, string> = {
  breakfast: 'Sarapan',
  lunch: 'Makan Siang',
  dinner: 'Makan Malam',
  snack: 'Camilan',
}

interface DailySummary {
  date: string
  calories: number
  protein: number
  items: MealLog[]
}

export function HistoryPage() {
  const { mealLogs, nutritionGoal, deleteMealLog } = useAppStore()
  const [expandedDate, setExpandedDate] = useState<string | null>(null)

  const targetCal = nutritionGoal?.targetCalories ?? 2000
  const targetProtein = nutritionGoal?.targetProtein ?? 140

  const dailySummaries = useMemo<DailySummary[]>(() => {
    const grouped = new Map<string, MealLog[]>()
    for (const log of mealLogs) {
      const list = grouped.get(log.date) ?? []
      list.push(log)
      grouped.set(log.date, list)
    }

    return Array.from(grouped.entries())
      .map(([date, items]) => ({
        date,
        calories: Math.round(items.reduce((s, i) => s + i.calories, 0)),
        protein: Math.round(items.reduce((s, i) => s + i.protein, 0)),
        items,
      }))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [mealLogs])

  return (
    <div className="space-y-4 pb-24">
      <div>
        <h1 className="text-xl font-bold">Riwayat Kalori &amp; Protein</h1>
        <p className="text-xs text-neutral-500">
          Target harian: {targetCal} kkal · Protein {targetProtein}g
        </p>
      </div>

      {dailySummaries.length === 0 ? (
        <div className="p-8 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-center text-sm text-neutral-500">
          Belum ada riwayat makanan. Mulai scan foto atau catat makanan pertamamu!
        </div>
      ) : (
        <div className="space-y-3">
          {dailySummaries.map((day) => {
            const isExpanded = expandedDate === day.date
            const calPct = Math.min(100, (day.calories / Math.max(1, targetCal)) * 100)
            const protPct = Math.min(100, (day.protein / Math.max(1, targetProtein)) * 100)
            const overCal = day.calories > targetCal

            return (
              <div
                key={day.date}
                className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedDate(isExpanded ? null : day.date)}
                  className="w-full p-4 text-left space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-emerald-500" />
                      <span className="font-semibold text-sm">
                        {new Date(`${day.date}T00:00:00`).toLocaleDateString('id-ID', {
                          weekday: 'short',
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-neutral-500">
                      <span>{day.items.length} item</span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex justify-between tabular-nums">
                        <span className="text-neutral-500">Kalori</span>
                        <span className={`font-semibold ${overCal ? 'text-rose-500' : 'text-emerald-500'}`}>
                          {day.calories} / {targetCal}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className={`h-full ${overCal ? 'bg-rose-500' : 'bg-emerald-500'}`}
                          style={{ width: `${calPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between tabular-nums">
                        <span className="text-neutral-500">Protein</span>
                        <span className="font-semibold text-blue-400">
                          {day.protein} / {targetProtein}g
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                        <div
                          className="h-full bg-blue-500"
                          style={{ width: `${protPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </button>

                {isExpanded && (
                  <div className="px-4 pb-3 pt-1 border-t border-neutral-100 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80">
                    {day.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-medium truncate">{item.foodName}</div>
                          <div className="text-[11px] text-neutral-500 tabular-nums">
                            {MEAL_LABEL[item.mealType]} · {Math.round(item.calories)} kkal · P{' '}
                            {Math.round(item.protein * 10) / 10}g
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => void deleteMealLog(item.id)}
                          className="p-1.5 text-neutral-400 hover:text-rose-500 shrink-0"
                          aria-label={`Hapus ${item.foodName}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
