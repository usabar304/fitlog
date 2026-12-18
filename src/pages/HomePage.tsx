import { useMemo } from 'react'
import { Play, Utensils, Flame, Calendar, Dumbbell, HeartPulse, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { calculateWeeklyStreak, formatWeight } from '../lib/math'
import { useTranslation } from '../lib/i18n'
import { MuscleHeatmap } from '../components/MuscleHeatmap'

export function HomePage() {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const { sessions, mealLogs, nutritionGoal, cardioSessions, settings } =
    useAppStore()

  const today = new Date().toISOString().slice(0, 10)
  const weeklyStreak = useMemo(
    () => calculateWeeklyStreak(sessions),
    [sessions]
  )
  const lastWorkout = sessions[0] ?? null

  const todayTotals = useMemo(
    () =>
      mealLogs
        .filter((m) => m.date === today)
        .reduce(
          (acc, m) => ({
            calories: acc.calories + m.calories,
            protein: acc.protein + m.protein,
          }),
          { calories: 0, protein: 0 }
        ),
    [mealLogs, today]
  )

  const targetCal = nutritionGoal?.targetCalories ?? 2000
  const targetProtein = nutritionGoal?.targetProtein ?? 140
  const remainingCal = Math.max(0, targetCal - Math.round(todayTotals.calories))

  return (
    <div className="space-y-5 pb-24">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">FitLog</h1>
        <p className="text-xs text-neutral-500">{t('home_greeting')}</p>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => navigate('/workout')}
          className="p-4 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-sm flex flex-col items-start gap-2 shadow-lg shadow-emerald-500/20 transition-colors min-h-[88px]"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>{t('home_start_workout')}</span>
        </button>

        <button
          type="button"
          onClick={() => navigate('/nutrition')}
          className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/50 font-bold text-sm flex flex-col items-start gap-2 transition-colors min-h-[88px]"
        >
          <Utensils className="w-5 h-5 text-emerald-500" />
          <span>{t('home_log_meal')}</span>
        </button>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-1.5 text-xs text-neutral-500">
            <Flame className="w-4 h-4 text-amber-500" />
            <span>{t('home_weekly_streak')}</span>
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {weeklyStreak}{' '}
            <span className="text-xs font-normal text-neutral-500">
              {t('home_weeks')}
            </span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <div className="text-xs text-neutral-500">
            {t('home_remaining_cal')}
          </div>
          <div className="text-2xl font-bold tabular-nums text-emerald-500 mt-1">
            {remainingCal}{' '}
            <span className="text-xs font-normal text-neutral-500">kcal</span>
          </div>
          <div className="text-[11px] text-neutral-500 mt-0.5">
            {t('home_protein_today')}: {Math.round(todayTotals.protein)}/
            {targetProtein}g
          </div>
        </div>
      </div>

      {/* Last Workout Summary */}
      <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2">
        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
          <Dumbbell className="w-3.5 h-3.5 text-emerald-500" />
          <span>{t('home_last_workout')}</span>
        </div>

        {lastWorkout ? (
          <div className="space-y-1">
            <div className="font-semibold text-base">{lastWorkout.name}</div>
            <div className="flex items-center gap-3 text-xs text-neutral-500">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" />
                {new Date(lastWorkout.startedAt).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                })}
              </span>
              <span>
                {lastWorkout.exercises.length} latihan ·{' '}
                {formatWeight(lastWorkout.totalVolumeKg, settings.unit)}{' '}
                {settings.unit}
              </span>
            </div>
          </div>
        ) : (
          <p className="text-xs text-neutral-500 py-2">
            {t('home_no_workout')}
          </p>
        )}
      </div>

      {/* Muscle Heatmap */}
      <MuscleHeatmap />

      {/* Body, Photos & Cardio Shortcut */}
      <button
        type="button"
        onClick={() => navigate('/body')}
        className="w-full p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between min-h-[56px]"
      >
        <div className="flex items-center gap-3 text-left">
          <HeartPulse className="w-5 h-5 text-emerald-500" />
          <div>
            <div className="text-sm font-semibold">Tubuh, Foto & Cardio</div>
            <div className="text-xs text-neutral-500">
              {cardioSessions.length} sesi cardio tercatat
            </div>
          </div>
        </div>
        <ChevronRight className="w-4 h-4 text-neutral-400" />
      </button>
    </div>
  )
}
