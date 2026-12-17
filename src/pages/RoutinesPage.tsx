import { useMemo, useState } from 'react'
import { Plus, Copy, Trash2, Edit3, Play, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { createId, nowISO } from '../lib/db'
import { ExercisePickerModal } from '../components/ExercisePickerModal'
import type { Routine, RoutineExercise } from '../types'

export function RoutinesPage() {
  const navigate = useNavigate()
  const {
    routines,
    exercises,
    saveRoutine,
    duplicateRoutine,
    deleteRoutine,
    startWorkout,
  } = useAppStore()

  const [editing, setEditing] = useState<Routine | null>(null)
  const [pickerOpen, setPickerOpen] = useState(false)

  const exerciseMap = useMemo(() => {
    const map = new Map<string, string>()
    for (const ex of exercises) map.set(ex.id, ex.name)
    return map
  }, [exercises])

  const startNew = () => {
    const ts = nowISO()
    setEditing({
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: '',
      description: '',
      exercises: [],
    })
  }

  const handleSave = async () => {
    if (!editing || !editing.name.trim()) return
    await saveRoutine({ ...editing, name: editing.name.trim() })
    setEditing(null)
  }

  const addExercise = (exerciseId: string) => {
    if (!editing) return
    const item: RoutineExercise = {
      id: createId(),
      exerciseId,
      targetSets: 3,
      targetRepsMin: 8,
      targetRepsMax: 12,
      restSeconds: 90,
    }
    setEditing({ ...editing, exercises: [...editing.exercises, item] })
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Rutinitas</h1>
        {!editing && (
          <button
            type="button"
            onClick={startNew}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Baru</span>
          </button>
        )}
      </div>

      {editing ? (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Nama Rutinitas
            </label>
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="Contoh: Upper Body A"
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Deskripsi (opsional)
            </label>
            <input
              type="text"
              value={editing.description ?? ''}
              onChange={(e) =>
                setEditing({ ...editing, description: e.target.value })
              }
              placeholder="Catatan singkat program..."
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-500">
                Daftar Latihan ({editing.exercises.length})
              </span>
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="text-xs font-semibold text-emerald-500"
              >
                + Tambah Latihan
              </button>
            </div>

            {editing.exercises.map((re, idx) => (
              <div
                key={re.id}
                className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 flex items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium truncate">
                    {idx + 1}. {exerciseMap.get(re.exerciseId) ?? 'Latihan'}
                  </div>
                  <div className="flex items-center gap-2 mt-1 text-xs text-neutral-500">
                    <label className="flex items-center gap-1">
                      Set:
                      <input
                        type="number"
                        value={re.targetSets}
                        onChange={(e) => {
                          const val = Math.max(1, parseInt(e.target.value, 10) || 1)
                          setEditing({
                            ...editing,
                            exercises: editing.exercises.map((item) =>
                              item.id === re.id
                                ? { ...item, targetSets: val }
                                : item
                            ),
                          })
                        }}
                        className="w-12 px-1.5 py-0.5 rounded bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-center"
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      Rep:
                      <input
                        type="number"
                        value={re.targetRepsMin}
                        onChange={(e) => {
                          const val = Math.max(1, parseInt(e.target.value, 10) || 1)
                          setEditing({
                            ...editing,
                            exercises: editing.exercises.map((item) =>
                              item.id === re.id
                                ? { ...item, targetRepsMin: val }
                                : item
                            ),
                          })
                        }}
                        className="w-12 px-1.5 py-0.5 rounded bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 text-center"
                      />
                    </label>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      exercises: editing.exercises.filter((x) => x.id !== re.id),
                    })
                  }
                  className="p-2 text-neutral-400 hover:text-red-500"
                  aria-label="Hapus latihan"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="flex-1 py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-medium min-h-[44px]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 py-2.5 rounded-xl bg-emerald-500 text-neutral-950 text-sm font-semibold min-h-[44px]"
            >
              Simpan
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {routines.map((routine) => (
            <div
              key={routine.id}
              className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{routine.name}</h3>
                  {routine.description && (
                    <p className="text-xs text-neutral-500 mt-0.5">
                      {routine.description}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await startWorkout(routine)
                    navigate('/')
                  }}
                  className="shrink-0 flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-500 text-neutral-950 text-xs font-bold min-h-[36px]"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Mulai</span>
                </button>
              </div>

              <div className="text-xs text-neutral-500 space-y-0.5">
                {routine.exercises.slice(0, 4).map((re) => (
                  <div key={re.id}>
                    • {exerciseMap.get(re.exerciseId) ?? 'Latihan'} ({re.targetSets}×{re.targetRepsMin}-{re.targetRepsMax})
                  </div>
                ))}
                {routine.exercises.length > 4 && (
                  <div className="text-neutral-400">
                    +{routine.exercises.length - 4} latihan lainnya
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                <button
                  type="button"
                  onClick={() => setEditing(routine)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[36px]"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => duplicateRoutine(routine.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-h-[36px]"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Duplikat</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (confirm(`Hapus rutinitas "${routine.name}"?`)) {
                      deleteRoutine(routine.id)
                    }
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-red-500 hover:bg-red-500/10 ml-auto min-h-[36px]"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <ExercisePickerModal
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={addExercise}
      />
    </div>
  )
}
