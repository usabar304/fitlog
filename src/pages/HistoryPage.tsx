import { useMemo, useState } from 'react'
import { Calendar, Trash2, MapPin, Edit3, X } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { formatWeight } from '../lib/math'
import type { WorkoutSession } from '../types'

export function HistoryPage() {
  const {
    sessions,
    gymProfiles,
    exercises,
    settings,
    deleteSession,
    updateCompletedSession,
  } = useAppStore()

  const [gymFilter, setGymFilter] = useState<string>('all')
  const [editingSession, setEditingSession] = useState<WorkoutSession | null>(
    null
  )

  const exerciseMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const e of exercises) m.set(e.id, e.name)
    return m
  }, [exercises])

  const gymMap = useMemo(() => {
    const m = new Map<string, string>()
    for (const g of gymProfiles) m.set(g.id, g.name)
    return m
  }, [gymProfiles])

  const filtered = useMemo(() => {
    if (gymFilter === 'all') return sessions
    return sessions.filter((s) => s.gymProfileId === gymFilter)
  }, [sessions, gymFilter])

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-bold">Riwayat Workout</h1>
        <select
          value={gymFilter}
          onChange={(e) => setGymFilter(e.target.value)}
          className="px-3 py-2 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium min-h-[40px]"
          aria-label="Filter per gym"
        >
          <option value="all">Semua Gym</option>
          {gymProfiles.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {editingSession && (
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-emerald-500/50 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm">Edit Sesi</h2>
            <button
              type="button"
              onClick={() => setEditingSession(null)}
              className="p-1 text-neutral-400"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <input
            type="text"
            value={editingSession.name}
            onChange={(e) =>
              setEditingSession({ ...editingSession, name: e.target.value })
            }
            className="w-full px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
          />
          <textarea
            value={editingSession.notes ?? ''}
            onChange={(e) =>
              setEditingSession({ ...editingSession, notes: e.target.value })
            }
            placeholder="Catatan sesi..."
            rows={2}
            className="w-full px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              await updateCompletedSession(editingSession)
              setEditingSession(null)
            }}
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm"
          >
            Simpan Perubahan
          </button>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-12 text-sm text-neutral-500">
          Belum ada riwayat workout. Mulai latihan pertamamu!
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((s) => {
            const gymName = s.gymProfileId ? gymMap.get(s.gymProfileId) : null
            return (
              <div
                key={s.id}
                className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{s.name}</h3>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 mt-0.5">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {new Date(s.startedAt).toLocaleDateString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </span>
                      {gymName && (
                        <span className="flex items-center gap-1 text-emerald-500">
                          <MapPin className="w-3 h-3" />
                          {gymName}
                        </span>
                      )}
                      <span>
                        Volume: {formatWeight(s.totalVolumeKg, settings.unit)}{' '}
                        {settings.unit}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setEditingSession(s)}
                      className="p-2 rounded-lg text-neutral-400 hover:text-emerald-500"
                      aria-label="Edit sesi"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirm(`Hapus riwayat "${s.name}"?`)) {
                          deleteSession(s.id)
                        }
                      }}
                      className="p-2 rounded-lg text-neutral-400 hover:text-red-500"
                      aria-label="Hapus sesi"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-neutral-500 space-y-1 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                  {s.exercises.map((ex) => {
                    const completedSets = ex.sets.filter((st) => st.completed)
                    return (
                      <div key={ex.id} className="flex justify-between">
                        <span className="truncate pr-2">
                          {completedSets.length}×{' '}
                          {exerciseMap.get(ex.exerciseId) ?? 'Latihan'}
                        </span>
                        <span className="shrink-0 font-mono tabular-nums">
                          {completedSets.length > 0
                            ? `${formatWeight(
                                Math.max(...completedSets.map((c) => c.weight)),
                                settings.unit
                              )} ${settings.unit}`
                            : '-'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
