import { useMemo } from 'react'
import { useAppStore } from '../store/useAppStore'
import type { MuscleGroup } from '../types'

function getIntensityColor(sets: number): string {
  if (sets === 0) return '#262626' // neutral-800
  if (sets <= 4) return '#065f46' // emerald-800
  if (sets <= 9) return '#10b981' // emerald-500
  return '#34d399' // emerald-400 (high volume)
}

export function MuscleHeatmap() {
  const sessions = useAppStore((s) => s.sessions)
  const exercises = useAppStore((s) => s.exercises)

  const muscleSets = useMemo(() => {
    const map = new Map<MuscleGroup, number>()
    const exMap = new Map(exercises.map((e) => [e.id, e]))
    const sevenDaysAgo = Date.now() - 7 * 24 * 60 * 60 * 1000

    for (const s of sessions) {
      if (s.status !== 'completed') continue
      if (new Date(s.startedAt).getTime() < sevenDaysAgo) continue
      for (const wEx of s.exercises) {
        const info = exMap.get(wEx.exerciseId)
        if (!info) continue
        const completedCount = wEx.sets.filter(
          (st) => st.completed && st.type !== 'warmup'
        ).length
        if (completedCount === 0) continue
        if (info.muscleGroup === 'full_body') {
          const allMuscles: MuscleGroup[] = [
            'chest',
            'back',
            'shoulders',
            'biceps',
            'triceps',
            'quads',
            'hamstrings',
            'glutes',
            'calves',
            'core',
          ]
          for (const m of allMuscles) {
            map.set(m, (map.get(m) ?? 0) + completedCount)
          }
        } else {
          map.set(
            info.muscleGroup,
            (map.get(info.muscleGroup) ?? 0) + completedCount
          )
        }
      }
    }
    return map
  }, [sessions, exercises])

  const c = (m: MuscleGroup) => getIntensityColor(muscleSets.get(m) ?? 0)

  return (
    <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Heatmap Otot (7 Hari Terakhir)</h2>
        <div className="flex items-center gap-1.5 text-[10px] text-neutral-500">
          <span className="w-2.5 h-2.5 rounded-xs bg-neutral-800 inline-block" />
          <span>0</span>
          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-800 inline-block" />
          <span>1-4</span>
          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500 inline-block" />
          <span>5-9</span>
          <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400 inline-block" />
          <span>10+ set</span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 pt-1">
        {/* Front View */}
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-neutral-500 mb-1">Depan</span>
          <svg viewBox="0 0 120 200" className="w-28 h-44">
            {/* Head */}
            <circle cx="60" cy="18" r="11" fill="#404040" />
            {/* Shoulders */}
            <rect x="30" y="34" width="14" height="16" rx="5" fill={c('shoulders')} />
            <rect x="76" y="34" width="14" height="16" rx="5" fill={c('shoulders')} />
            {/* Chest */}
            <rect x="45" y="34" width="30" height="22" rx="4" fill={c('chest')} />
            {/* Core */}
            <rect x="48" y="58" width="24" height="34" rx="4" fill={c('core')} />
            {/* Biceps */}
            <rect x="24" y="52" width="11" height="28" rx="4" fill={c('biceps')} />
            <rect x="85" y="52" width="11" height="28" rx="4" fill={c('biceps')} />
            {/* Quads */}
            <rect x="42" y="96" width="16" height="46" rx="5" fill={c('quads')} />
            <rect x="62" y="96" width="16" height="46" rx="5" fill={c('quads')} />
            {/* Calves */}
            <rect x="44" y="146" width="12" height="34" rx="4" fill={c('calves')} />
            <rect x="64" y="146" width="12" height="34" rx="4" fill={c('calves')} />
          </svg>
        </div>

        {/* Back View */}
        <div className="flex flex-col items-center">
          <span className="text-[11px] text-neutral-500 mb-1">Belakang</span>
          <svg viewBox="0 0 120 200" className="w-28 h-44">
            {/* Head */}
            <circle cx="60" cy="18" r="11" fill="#404040" />
            {/* Shoulders */}
            <rect x="30" y="34" width="14" height="16" rx="5" fill={c('shoulders')} />
            <rect x="76" y="34" width="14" height="16" rx="5" fill={c('shoulders')} />
            {/* Back */}
            <rect x="45" y="34" width="30" height="42" rx="5" fill={c('back')} />
            {/* Triceps */}
            <rect x="24" y="52" width="11" height="28" rx="4" fill={c('triceps')} />
            <rect x="85" y="52" width="11" height="28" rx="4" fill={c('triceps')} />
            {/* Glutes */}
            <rect x="43" y="78" width="34" height="20" rx="6" fill={c('glutes')} />
            {/* Hamstrings */}
            <rect x="42" y="100" width="16" height="42" rx="5" fill={c('hamstrings')} />
            <rect x="62" y="100" width="16" height="42" rx="5" fill={c('hamstrings')} />
            {/* Calves */}
            <rect x="44" y="146" width="12" height="34" rx="4" fill={c('calves')} />
            <rect x="64" y="146" width="12" height="34" rx="4" fill={c('calves')} />
          </svg>
        </div>
      </div>
    </div>
  )
}
