import { useEffect, useMemo, useState } from 'react'
import {
  Play,
  Plus,
  Check,
  Trash2,
  Timer,
  Trophy,
  RefreshCw,
  MapPin,
  Sparkles,
  X,
  Disc,
  Flame,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import {
  formatDuration,
  formatWeight,
  getPreviousSetsForExercise,
  suggestNextWeightKg,
  toKg,
} from '../lib/math'
import { ExercisePickerModal } from '../components/ExercisePickerModal'
import { PlateCalculatorModal } from '../components/PlateCalculatorModal'
import { CUTTING_PRESET_5_DAYS } from '../lib/cuttingPresets'
import type { SetType } from '../types'

const SET_TYPE_BADGE: Record<SetType, { label: string; cls: string }> = {
  normal: { label: 'N', cls: 'bg-neutral-200 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300' },
  warmup: { label: 'W', cls: 'bg-amber-500/20 text-amber-500' },
  drop: { label: 'D', cls: 'bg-purple-500/20 text-purple-400' },
  failure: { label: 'F', cls: 'bg-red-500/20 text-red-400' },
}

const SET_TYPE_ORDER: SetType[] = ['normal', 'warmup', 'drop', 'failure']

export function WorkoutPage() {
  const {
    activeWorkout,
    routines,
    exercises,
    sessions,
    gymProfiles,
    settings,
    setActiveGymId,
    startWorkout,
    startPresetWorkout,
    updateActiveWorkoutMeta,
    addExerciseToWorkout,
    replaceExerciseInWorkout,
    removeExerciseFromWorkout,
    addSetToExercise,
    prependWarmupSets,
    updateSet,
    removeSet,
    finishWorkout,
    discardWorkout,
  } = useAppStore()

  const [elapsedSec, setElapsedSec] = useState(0)
  const [restRemaining, setRestRemaining] = useState<number | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [replacingEx, setReplacingEx] = useState<{
    workoutExId: string
    exerciseId: string
  } | null>(null)
  const [prBanner, setPrBanner] = useState<string | null>(null)
  const [plateCalcOpen, setPlateCalcOpen] = useState(false)

  // Live workout duration
  useEffect(() => {
    if (!activeWorkout) {
      setElapsedSec(0)
      return
    }
    const update = () => {
      const diff = Math.floor(
        (Date.now() - new Date(activeWorkout.startedAt).getTime()) / 1000
      )
      setElapsedSec(Math.max(0, diff))
    }
    update()
    const id = setInterval(update, 1000)
    return () => clearInterval(id)
  }, [activeWorkout?.id, activeWorkout?.startedAt])

  // Rest timer countdown
  useEffect(() => {
    if (restRemaining === null) return
    if (restRemaining <= 0) {
      setRestRemaining(null)
      return
    }
    const id = setInterval(() => {
      setRestRemaining((prev) => (prev !== null && prev > 1 ? prev - 1 : null))
    }, 1000)
    return () => clearInterval(id)
  }, [restRemaining])

  const exerciseMap = useMemo(() => {
    const map = new Map<string, (typeof exercises)[number]>()
    for (const ex of exercises) map.set(ex.id, ex)
    return map
  }, [exercises])

  if (!activeWorkout) {
    return (
      <div className="space-y-6 pb-24">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">FitLog</h1>
            <p className="text-xs text-neutral-500">Siap latihan hari ini?</p>
          </div>
          <Link
            to="/gyms"
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium min-h-[44px]"
          >
            <MapPin className="w-3.5 h-3.5 text-emerald-500" />
            <span>
              {gymProfiles.find((g) => g.id === settings.activeGymId)?.name ??
                'Pilih Gym'}
            </span>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => startWorkout(null)}
          className="w-full py-4 px-5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-neutral-950 font-bold text-base flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-colors min-h-[52px]"
        >
          <Play className="w-5 h-5 fill-current" />
          <span>Mulai Workout Kosong</span>
        </button>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">
              Jadwal Cutting 5 Hari (Home Gym)
            </h2>
            <span className="text-[11px] font-medium text-emerald-500">
              Preset
            </span>
          </div>

          <div className="space-y-2.5">
            {CUTTING_PRESET_5_DAYS.map((preset) => (
              <div
                key={preset.id}
                className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm truncate">
                    {preset.title}
                  </h3>
                  <p className="text-xs text-neutral-500 truncate mt-0.5">
                    {preset.subtitle}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startPresetWorkout(preset)}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold text-xs hover:bg-emerald-500/25 min-h-[44px]"
                >
                  Muat
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-500 uppercase tracking-wider">
              Mulai dari Rutinitas
            </h2>
            <Link
              to="/routines"
              className="text-xs text-emerald-500 font-medium"
            >
              Kelola
            </Link>
          </div>

          <div className="space-y-2.5">
            {routines.map((routine) => (
              <div
                key={routine.id}
                className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h3 className="font-semibold text-sm truncate">
                    {routine.name}
                  </h3>
                  <p className="text-xs text-neutral-500 truncate mt-0.5">
                    {routine.exercises.length} latihan
                    {routine.description ? ` · ${routine.description}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => startWorkout(routine)}
                  className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold text-xs hover:bg-emerald-500/25 min-h-[44px]"
                >
                  Mulai
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-28">
      {/* Header */}
      <div className="sticky top-0 z-30 -mx-4 px-4 py-3 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md border-b border-neutral-200 dark:border-neutral-800 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <input
            type="text"
            value={activeWorkout.name}
            onChange={(e) => updateActiveWorkoutMeta({ name: e.target.value })}
            className="font-bold text-lg bg-transparent focus:outline-none focus:ring-1 focus:ring-emerald-500 rounded px-1 -ml-1 min-w-0 flex-1"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                if (confirm('Batalkan workout ini?')) discardWorkout()
              }}
              className="px-3 py-2 rounded-xl text-xs font-medium text-red-500 hover:bg-red-500/10 min-h-[44px]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={finishWorkout}
              className="px-4 py-2 rounded-xl bg-emerald-500 text-neutral-950 font-bold text-xs min-h-[44px]"
            >
              Selesai
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-neutral-500">
          <div className="flex items-center gap-3">
            <span className="font-mono tabular-nums font-semibold text-emerald-500">
              {formatDuration(elapsedSec)}
            </span>
            <span>
              Volume:{' '}
              <strong className="tabular-nums text-neutral-900 dark:text-neutral-100">
                {formatWeight(activeWorkout.totalVolumeKg, settings.unit)}{' '}
                {settings.unit}
              </strong>
            </span>
          </div>

          <select
            value={activeWorkout.gymProfileId ?? ''}
            onChange={(e) => {
              const val = e.target.value || null
              updateActiveWorkoutMeta({ gymProfileId: val })
              setActiveGymId(val)
            }}
            className="bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg px-2 py-1 text-xs"
            aria-label="Pilih Gym Aktif"
          >
            <option value="">Tanpa Gym</option>
            {gymProfiles.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>

        {/* Rest Timer Bar */}
        {restRemaining !== null && (
          <div className="flex items-center justify-between bg-emerald-500/15 border border-emerald-500/30 rounded-xl px-3 py-2 text-xs">
            <div className="flex items-center gap-2 text-emerald-500 font-semibold tabular-nums">
              <Timer className="w-4 h-4 animate-pulse" />
              <span>Istirahat: {formatDuration(restRemaining)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setRestRemaining((r) => Math.max(0, (r ?? 0) - 15))
                }
                className="px-2 py-1 rounded-lg bg-neutral-900/50 text-neutral-200"
              >
                -15s
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining((r) => (r ?? 0) + 15)}
                className="px-2 py-1 rounded-lg bg-neutral-900/50 text-neutral-200"
              >
                +15s
              </button>
              <button
                type="button"
                onClick={() => setRestRemaining(null)}
                className="px-2 py-1 rounded-lg bg-emerald-500 text-neutral-950 font-semibold"
              >
                Skip
              </button>
            </div>
          </div>
        )}

        {prBanner && (
          <div className="flex items-center justify-between bg-amber-500/15 border border-amber-500/40 rounded-xl px-3 py-2 text-xs text-amber-400 font-semibold">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4" />
              <span>{prBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => setPrBanner(null)}
              aria-label="Tutup notifikasi PR"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Exercises List */}
      <div className="space-y-4">
        {activeWorkout.exercises.map((wEx) => {
          const exInfo = exerciseMap.get(wEx.exerciseId)
          const prevSets = getPreviousSetsForExercise(
            wEx.exerciseId,
            sessions,
            activeWorkout.id
          )
          const suggestedKg = suggestNextWeightKg(prevSets)

          return (
            <div
              key={wEx.id}
              className="rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-base text-emerald-600 dark:text-emerald-400">
                    {exInfo?.name ?? 'Latihan'}
                  </h3>
                  {suggestedKg !== null && (
                    <div className="flex items-center gap-1 text-[11px] text-neutral-500 mt-0.5">
                      <Sparkles className="w-3 h-3 text-emerald-500" />
                      <span>
                        Saran beban: {formatWeight(suggestedKg, settings.unit)}{' '}
                        {settings.unit}
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const workingW =
                        wEx.sets.find((s) => s.type === 'normal' && s.weight > 0)
                          ?.weight ??
                        suggestedKg ??
                        40
                      void prependWarmupSets(wEx.id, workingW)
                    }}
                    className="p-2 rounded-lg text-neutral-400 hover:text-amber-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[36px] min-h-[36px] flex items-center justify-center"
                    title="Generate Warm-up Sets (40%, 60%, 80%)"
                  >
                    <Flame className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPlateCalcOpen(true)}
                    className="p-2 rounded-lg text-neutral-400 hover:text-emerald-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[36px] min-h-[36px] flex items-center justify-center"
                    title="Kalkulator Piring Barbel"
                  >
                    <Disc className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReplacingEx({
                        workoutExId: wEx.id,
                        exerciseId: wEx.exerciseId,
                      })
                    }
                    className="p-2 rounded-lg text-neutral-400 hover:text-emerald-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[36px] min-h-[36px] flex items-center justify-center"
                    title="Ganti latihan"
                  >
                    <RefreshCw className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeExerciseFromWorkout(wEx.id)}
                    className="p-2 rounded-lg text-neutral-400 hover:text-red-500 hover:bg-red-500/10 min-w-[36px] min-h-[36px] flex items-center justify-center"
                    title="Hapus latihan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Set Table Header */}
              <div className="grid grid-cols-12 gap-1.5 text-[11px] font-medium text-neutral-500 text-center px-1">
                <div className="col-span-1">Set</div>
                <div className="col-span-3">Prev</div>
                <div className="col-span-3">{settings.unit}</div>
                <div className="col-span-2">Rep</div>
                <div className="col-span-1">RPE</div>
                <div className="col-span-2">✓</div>
              </div>

              {/* Sets */}
              <div className="space-y-2">
                {wEx.sets.map((s, idx) => {
                  const prev = prevSets[idx]
                  const badge = SET_TYPE_BADGE[s.type]

                  return (
                    <div
                      key={s.id}
                      className={`grid grid-cols-12 gap-1.5 items-center rounded-xl p-1 transition-colors ${
                        s.completed
                          ? 'bg-emerald-500/10'
                          : 'bg-neutral-50 dark:bg-neutral-800/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          const nextType =
                            SET_TYPE_ORDER[
                              (SET_TYPE_ORDER.indexOf(s.type) + 1) %
                                SET_TYPE_ORDER.length
                            ]
                          updateSet(wEx.id, s.id, { type: nextType })
                        }}
                        className={`col-span-1 h-9 rounded-lg text-xs font-bold flex items-center justify-center ${badge.cls}`}
                        title="Klik untuk ubah tipe set"
                      >
                        {s.type === 'normal' ? s.setNumber : badge.label}
                      </button>

                      <div className="col-span-3 text-[11px] text-neutral-500 text-center truncate">
                        {prev
                          ? `${formatWeight(prev.weight, settings.unit)}×${prev.reps}`
                          : '-'}
                      </div>

                      <input
                        type="number"
                        inputMode="decimal"
                        value={
                          s.weight ? formatWeight(s.weight, settings.unit) : ''
                        }
                        onChange={(e) => {
                          const val = parseFloat(e.target.value)
                          updateSet(wEx.id, s.id, {
                            weight: Number.isNaN(val)
                              ? 0
                              : toKg(val, settings.unit),
                          })
                        }}
                        placeholder="0"
                        className="col-span-3 h-9 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-center text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />

                      <input
                        type="number"
                        inputMode="numeric"
                        value={s.reps || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value, 10)
                          updateSet(wEx.id, s.id, {
                            reps: Number.isNaN(val) ? 0 : val,
                          })
                        }}
                        placeholder="0"
                        className="col-span-2 h-9 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-center text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />

                      <input
                        type="number"
                        inputMode="decimal"
                        step="0.5"
                        max="10"
                        value={s.rpe ?? ''}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value)
                          updateSet(wEx.id, s.id, {
                            rpe: Number.isNaN(val) ? null : val,
                          })
                        }}
                        placeholder="-"
                        className="col-span-1 h-9 rounded-lg bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-center text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
                      />

                      <div className="col-span-2 flex items-center justify-center gap-1">
                        <button
                          type="button"
                          onClick={async () => {
                            const nextCompleted = !s.completed
                            const res = await updateSet(wEx.id, s.id, {
                              completed: nextCompleted,
                            })
                            if (nextCompleted) {
                              setRestRemaining(
                                wEx.restSeconds || settings.defaultRestSeconds
                              )
                              if (res.hitWeightPR || res.hit1RMPR) {
                                setPrBanner(
                                  `PR Baru di ${exInfo?.name ?? 'Latihan'}!`
                                )
                              }
                            }
                          }}
                          className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                            s.completed
                              ? 'bg-emerald-500 text-neutral-950'
                              : 'bg-neutral-200 dark:bg-neutral-700 text-neutral-500'
                          }`}
                          aria-label="Selesai set"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        {(s.isWeightPR || s.is1RMPR) && (
                          <Trophy
                            className="w-3.5 h-3.5 text-amber-400 shrink-0"
                            aria-label="Personal Record"
                          />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => addSetToExercise(wEx.id)}
                  className="text-xs font-semibold text-emerald-500 hover:text-emerald-400 py-1.5 px-2 rounded-lg"
                >
                  + Tambah Set
                </button>
                {wEx.sets.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const last = wEx.sets[wEx.sets.length - 1]
                      if (last) removeSet(wEx.id, last.id)
                    }}
                    className="text-xs text-neutral-500 hover:text-red-500 py-1.5 px-2"
                  >
                    Hapus Set Terakhir
                  </button>
                )}
              </div>
            </div>
          )
        })}
      </div>

      <button
        type="button"
        onClick={() => setPickerOpen(true)}
        className="w-full py-3.5 rounded-2xl border-2 border-dashed border-neutral-300 dark:border-neutral-700 text-sm font-semibold text-neutral-600 dark:text-neutral-300 hover:border-emerald-500 hover:text-emerald-500 transition-colors flex items-center justify-center gap-2 min-h-[48px]"
      >
        <Plus className="w-4 h-4" />
        <span>Tambah Latihan</span>
      </button>

      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={(exId) => addExerciseToWorkout(exId)}
      />

      <ExercisePickerModal
        isOpen={replacingEx !== null}
        onClose={() => setReplacingEx(null)}
        title="Ganti Latihan"
        replaceExerciseId={replacingEx?.exerciseId ?? null}
        onSelect={(newExId) => {
          if (replacingEx) {
            replaceExerciseInWorkout(replacingEx.workoutExId, newExId)
          }
        }}
      />

      <PlateCalculatorModal
        isOpen={plateCalcOpen}
        onClose={() => setPlateCalcOpen(false)}
      />
    </div>
  )
}
