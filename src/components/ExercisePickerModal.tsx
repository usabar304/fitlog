import { useMemo, useState } from 'react'
import { Search, X, RefreshCw, Check, Plus, ArrowLeft } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { createId, nowISO } from '../lib/db'
import type { EquipmentType, Exercise, MuscleGroup } from '../types'

interface ExercisePickerModalProps {
  isOpen: boolean
  onClose: () => void
  onSelect: (exerciseId: string) => void
  title?: string
  replaceExerciseId?: string | null
}

const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  chest: 'Dada',
  back: 'Punggung',
  shoulders: 'Bahu',
  biceps: 'Bisep',
  triceps: 'Trisep',
  quads: 'Paha Depan',
  hamstrings: 'Paha Belakang',
  glutes: 'Bokong',
  calves: 'Betis',
  core: 'Perut',
  full_body: 'Seluruh Tubuh',
}

const PRIMARY_MUSCLE_OPTIONS: { value: MuscleGroup; label: string }[] = [
  { value: 'chest', label: 'Chest' },
  { value: 'back', label: 'Back' },
  { value: 'quads', label: 'Legs' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'biceps', label: 'Biceps' },
  { value: 'triceps', label: 'Triceps' },
  { value: 'core', label: 'Core' },
  { value: 'full_body', label: 'Full Body' },
]

const EQUIPMENT_OPTIONS: { value: EquipmentType; label: string }[] = [
  { value: 'bodyweight', label: 'Bodyweight' },
  { value: 'dumbbell', label: 'Dumbbell' },
  { value: 'barbell', label: 'Barbell' },
  { value: 'cable', label: 'Cable' },
  { value: 'machine', label: 'Machine' },
  { value: 'other', label: 'Lainnya' },
]

export function ExercisePickerModal({
  isOpen,
  onClose,
  onSelect,
  title = 'Pilih Latihan',
  replaceExerciseId = null,
}: ExercisePickerModalProps) {
  const exercises = useAppStore((s) => s.exercises)
  const gymProfiles = useAppStore((s) => s.gymProfiles)
  const activeGymId = useAppStore((s) => s.settings.activeGymId)
  const saveExercise = useAppStore((s) => s.saveExercise)

  const [query, setQuery] = useState('')
  const [muscleFilter, setMuscleFilter] = useState<string>('all')
  const [showAllEquipment, setShowAllEquipment] = useState(false)

  // Custom Exercise form state
  const [isCreating, setIsCreating] = useState(false)
  const [newName, setNewName] = useState('')
  const [newMuscle, setNewMuscle] = useState<MuscleGroup>('chest')
  const [newSecondary, setNewSecondary] = useState<MuscleGroup | ''>('')
  const [newEquipment, setNewEquipment] = useState<EquipmentType>('dumbbell')
  const [saving, setSaving] = useState(false)

  const resetCreateForm = () => {
    setNewName('')
    setNewMuscle('chest')
    setNewSecondary('')
    setNewEquipment('dumbbell')
    setIsCreating(false)
  }

  const handleClose = () => {
    resetCreateForm()
    onClose()
  }

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = newName.trim()
    if (!trimmed || saving) return
    setSaving(true)
    try {
      const ts = nowISO()
      const newEx: Exercise = {
        id: `ex-custom-${createId()}`,
        user_id: null,
        created_at: ts,
        updated_at: ts,
        deleted_at: null,
        name: trimmed,
        muscleGroup: newMuscle,
        secondaryMuscles: newSecondary && newSecondary !== newMuscle ? [newSecondary] : [],
        equipment: [newEquipment],
        isCustom: true,
      }
      await saveExercise(newEx)
      onSelect(newEx.id)
      resetCreateForm()
      onClose()
    } finally {
      setSaving(false)
    }
  }

  const activeGym = useMemo(
    () => gymProfiles.find((g) => g.id === activeGymId) ?? null,
    [gymProfiles, activeGymId]
  )

  const isCompatible = (ex: Exercise): boolean => {
    if (!activeGym) return true
    if (ex.equipment.includes('bodyweight')) return true
    return ex.equipment.every((eq) => activeGym.equipment.includes(eq))
  }

  const suggestedSubstitutes = useMemo(() => {
    if (!replaceExerciseId) return []
    const target = exercises.find((e) => e.id === replaceExerciseId)
    if (!target) return []
    const subIds = target.substitutes ?? []
    const directSubs = exercises.filter((e) => subIds.includes(e.id))
    if (directSubs.length > 0) return directSubs
    return exercises
      .filter(
        (e) =>
          e.id !== target.id &&
          e.muscleGroup === target.muscleGroup &&
          isCompatible(e)
      )
      .slice(0, 4)
  }, [replaceExerciseId, exercises, activeGym])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return exercises.filter((ex) => {
      if (muscleFilter !== 'all' && ex.muscleGroup !== muscleFilter) {
        return false
      }
      if (!showAllEquipment && !isCompatible(ex)) {
        return false
      }
      if (q && !ex.name.toLowerCase().includes(q)) {
        return false
      }
      return true
    })
  }, [exercises, query, muscleFilter, showAllEquipment, activeGym])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs">
      <div className="w-full max-w-lg bg-white dark:bg-neutral-900 rounded-t-2xl sm:rounded-2xl border border-neutral-200 dark:border-neutral-800 max-h-[88vh] flex flex-col">
        <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            {isCreating && (
              <button
                type="button"
                onClick={() => setIsCreating(false)}
                className="p-2 -ml-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
                aria-label="Kembali"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
            )}
            <h2 className="text-base font-semibold">
              {isCreating ? 'Tambah Gerakan Baru' : title}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {isCreating ? (
          <form onSubmit={handleCreateSubmit} className="p-4 space-y-4 overflow-y-auto flex-1">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-500">
                Nama Gerakan *
              </label>
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Contoh: Bulgarian Split Squat"
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-500">
                Kelompok Otot Utama *
              </label>
              <div className="grid grid-cols-4 gap-2">
                {PRIMARY_MUSCLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setNewMuscle(opt.value)}
                    className={`px-2 py-2.5 rounded-xl text-xs font-semibold border transition-colors min-h-[44px] ${
                      newMuscle === opt.value
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-500'
                        : 'bg-neutral-100 dark:bg-neutral-800 border-transparent text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-500">
                Kelompok Otot Sekunder (opsional)
              </label>
              <select
                value={newSecondary}
                onChange={(e) => setNewSecondary(e.target.value as MuscleGroup | '')}
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              >
                <option value="">Tidak ada</option>
                {PRIMARY_MUSCLE_OPTIONS.filter((o) => o.value !== newMuscle).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-neutral-500">
                Peralatan *
              </label>
              <div className="grid grid-cols-3 gap-2">
                {EQUIPMENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setNewEquipment(opt.value)}
                    className={`px-2 py-2.5 rounded-xl text-xs font-semibold border transition-colors min-h-[44px] ${
                      newEquipment === opt.value
                        ? 'bg-emerald-500/15 border-emerald-500 text-emerald-500'
                        : 'bg-neutral-100 dark:bg-neutral-800 border-transparent text-neutral-600 dark:text-neutral-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={!newName.trim() || saving}
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-neutral-950 font-bold text-sm min-h-[48px] transition-colors"
            >
              {saving ? 'Menyimpan...' : 'Simpan & Tambahkan ke Sesi'}
            </button>
          </form>
        ) : (
          <>
        <div className="p-4 space-y-3 border-b border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nama latihan..."
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 min-h-[44px]"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setNewName(query.trim())
                setIsCreating(true)
              }}
              className="shrink-0 px-3 py-2.5 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1.5 hover:bg-emerald-500/25 min-h-[44px]"
            >
              <Plus className="w-4 h-4" />
              <span>Baru</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <select
              value={muscleFilter}
              onChange={(e) => setMuscleFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="all">Semua Otot</option>
              {Object.entries(MUSCLE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>

            {activeGym && (
              <label className="flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={showAllEquipment}
                  onChange={(e) => setShowAllEquipment(e.target.checked)}
                  className="rounded accent-emerald-500 w-4 h-4"
                />
                <span>Tampilkan semua alat</span>
              </label>
            )}
          </div>
        </div>

        <div className="overflow-y-auto p-4 space-y-2 flex-1">
          {suggestedSubstitutes.length > 0 && (
            <div className="mb-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400 mb-2">
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Saran Pengganti Otomatis</span>
              </div>
              <div className="space-y-1.5">
                {suggestedSubstitutes.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => {
                      onSelect(sub.id)
                      onClose()
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition-colors flex items-center justify-between min-h-[44px]"
                  >
                    <div>
                      <div className="text-sm font-medium">{sub.name}</div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {MUSCLE_LABELS[sub.muscleGroup]} · {sub.equipment.join(', ')}
                      </div>
                    </div>
                    <Check className="w-4 h-4 text-emerald-500" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {filtered.length === 0 ? (
            <p className="text-center text-sm text-neutral-500 py-8">
              Tidak ada latihan yang cocok. Coba centang &quot;Tampilkan semua alat&quot;.
            </p>
          ) : (
            filtered.map((ex) => {
              const compat = isCompatible(ex)
              return (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => {
                    onSelect(ex.id)
                    onClose()
                  }}
                  className="w-full text-left px-3 py-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors flex items-center justify-between min-h-[44px]"
                >
                  <div>
                    <div className="text-sm font-medium">{ex.name}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">
                      {MUSCLE_LABELS[ex.muscleGroup]} · {ex.equipment.join(', ')}
                    </div>
                  </div>
                  {!compat && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-medium">
                      Alat kurang
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>
          </>
        )}
      </div>
    </div>
  )
}
