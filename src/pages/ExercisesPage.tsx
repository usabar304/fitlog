import { useMemo, useState } from 'react'
import { Search, Plus, ArrowLeft, Trophy } from 'lucide-react'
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
import { estimate1RM, formatWeight, getExercisePRs } from '../lib/math'
import type { EquipmentType, Exercise, MuscleGroup } from '../types'

const MUSCLE_GROUPS: MuscleGroup[] = [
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
  'full_body',
]

export function ExercisesPage() {
  const { exercises, sessions, settings, saveExercise } = useAppStore()
  const [query, setQuery] = useState('')
  const [selectedEx, setSelectedEx] = useState<Exercise | null>(null)
  const [creating, setCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newMuscle, setNewMuscle] = useState<MuscleGroup>('chest')
  const [newEquip, setNewEquip] = useState<EquipmentType>('dumbbell')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((e) => !q || e.name.toLowerCase().includes(q))
  }, [exercises, query])

  const chartData = useMemo(() => {
    if (!selectedEx) return []
    const points: { date: string; est1RM: number; maxWeight: number }[] = []
    const sorted = [...sessions].sort(
      (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime()
    )
    for (const s of sorted) {
      const found = s.exercises.find((e) => e.exerciseId === selectedEx.id)
      if (!found) continue
      let best1RM = 0
      let bestW = 0
      for (const set of found.sets) {
        if (!set.completed || set.type === 'warmup') continue
        if (set.weight > bestW) bestW = set.weight
        const est = estimate1RM(set.weight, set.reps)
        if (est > best1RM) best1RM = est
      }
      if (best1RM > 0) {
        points.push({
          date: new Date(s.startedAt).toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'short',
          }),
          est1RM: formatWeight(best1RM, settings.unit),
          maxWeight: formatWeight(bestW, settings.unit),
        })
      }
    }
    return points
  }, [selectedEx, sessions, settings.unit])

  const handleCreate = async () => {
    if (!newName.trim()) return
    const ts = nowISO()
    await saveExercise({
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: newName.trim(),
      muscleGroup: newMuscle,
      secondaryMuscles: [],
      equipment: [newEquip],
      isCustom: true,
    })
    setNewName('')
    setCreating(false)
  }

  if (selectedEx) {
    const prs = getExercisePRs(selectedEx.id, sessions)
    return (
      <div className="space-y-4 pb-24">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedEx(null)}
            className="p-2 -ml-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-lg font-bold">{selectedEx.name}</h1>
            <p className="text-xs text-neutral-500 capitalize">
              {selectedEx.muscleGroup} · {selectedEx.equipment.join(', ')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center gap-1.5 text-xs text-neutral-500">
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span>Beban Maks (PR)</span>
            </div>
            <div className="text-xl font-bold tabular-nums mt-1">
              {formatWeight(prs.maxWeightKg, settings.unit)} {settings.unit}
            </div>
          </div>
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <div className="flex items-center gap-1.5 text-xs text-neutral-500">
              <Trophy className="w-3.5 h-3.5 text-emerald-500" />
              <span>Estimasi 1RM</span>
            </div>
            <div className="text-xl font-bold tabular-nums mt-1">
              {formatWeight(prs.max1RMKg, settings.unit)} {settings.unit}
            </div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
          <h2 className="text-sm font-semibold mb-3">
            Progres Estimasi 1RM ({settings.unit})
          </h2>
          {chartData.length === 0 ? (
            <p className="text-xs text-neutral-500 py-8 text-center">
              Belum ada riwayat latihan untuk grafik ini.
            </p>
          ) : (
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} width={40} />
                  <Tooltip />
                  <Line
                    type="monotone"
                    dataKey="est1RM"
                    stroke="#10b981"
                    strokeWidth={2.5}
                    dot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Library Latihan ({exercises.length})</h1>
        <button
          type="button"
          onClick={() => setCreating(!creating)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
        >
          <Plus className="w-4 h-4" />
          <span>Custom</span>
        </button>
      </div>

      {creating && (
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Nama latihan baru..."
            className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <select
              value={newMuscle}
              onChange={(e) => setNewMuscle(e.target.value as MuscleGroup)}
              className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
            >
              {MUSCLE_GROUPS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={newEquip}
              onChange={(e) => setNewEquip(e.target.value as EquipmentType)}
              className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
            >
              <option value="dumbbell">Dumbbell</option>
              <option value="barbell">Barbell</option>
              <option value="cable">Cable</option>
              <option value="machine">Machine</option>
              <option value="bodyweight">Bodyweight</option>
            </select>
          </div>
          <button
            type="button"
            onClick={handleCreate}
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm"
          >
            Simpan Latihan
          </button>
        </div>
      )}

      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari latihan..."
          className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      <div className="space-y-2">
        {filtered.map((ex) => (
          <button
            key={ex.id}
            type="button"
            onClick={() => setSelectedEx(ex)}
            className="w-full text-left p-3.5 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 hover:border-emerald-500/50 transition-colors flex items-center justify-between min-h-[44px]"
          >
            <div>
              <div className="font-medium text-sm">{ex.name}</div>
              <div className="text-xs text-neutral-500 capitalize">
                {ex.muscleGroup} · {ex.equipment.join(', ')}
              </div>
            </div>
            {ex.isCustom && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-medium">
                Custom
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
