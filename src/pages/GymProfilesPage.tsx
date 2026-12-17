import { useState } from 'react'
import { Plus, Trash2, Check, Building2, Home, Hotel, Trees, ArrowLeft } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { createId, nowISO } from '../lib/db'
import type { EquipmentType, GymProfile, GymType } from '../types'

const GYM_TYPES: { value: GymType; label: string; icon: typeof Home }[] = [
  { value: 'home', label: 'Home Gym', icon: Home },
  { value: 'commercial', label: 'Komersial', icon: Building2 },
  { value: 'hotel', label: 'Hotel', icon: Hotel },
  { value: 'outdoor', label: 'Outdoor', icon: Trees },
]

const EQUIPMENT_LIST: { value: EquipmentType; label: string }[] = [
  { value: 'barbell', label: 'Barbell' },
  { value: 'dumbbell', label: 'Dumbbell' },
  { value: 'bench', label: 'Bench' },
  { value: 'rack', label: 'Squat Rack' },
  { value: 'cable', label: 'Cable Machine' },
  { value: 'machine', label: 'Mesin Isolasi' },
  { value: 'pullup_bar', label: 'Pull-up Bar' },
  { value: 'ez_bar', label: 'EZ-Bar' },
  { value: 'smith_machine', label: 'Smith Machine' },
  { value: 'kettlebell', label: 'Kettlebell' },
  { value: 'bands', label: 'Resistance Bands' },
  { value: 'bodyweight', label: 'Bodyweight' },
]

export function GymProfilesPage() {
  const navigate = useNavigate()
  const gymProfiles = useAppStore((s) => s.gymProfiles)
  const activeGymId = useAppStore((s) => s.settings.activeGymId)
  const setActiveGymId = useAppStore((s) => s.setActiveGymId)
  const saveGymProfile = useAppStore((s) => s.saveGymProfile)
  const deleteGymProfile = useAppStore((s) => s.deleteGymProfile)

  const [editing, setEditing] = useState<GymProfile | null>(null)
  const [dumbbellInput, setDumbbellInput] = useState('')
  const [plateInput, setPlateInput] = useState('')

  const startNew = () => {
    const ts = nowISO()
    setEditing({
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: '',
      type: 'home',
      equipment: ['dumbbell', 'bodyweight'],
      customDumbbells: [5, 10, 15, 20],
      customPlates: [2.5, 5, 10],
    })
  }

  const startEdit = (gym: GymProfile) => {
    setEditing({ ...gym })
    setDumbbellInput(gym.customDumbbells.join(', '))
    setPlateInput(gym.customPlates.join(', '))
  }

  const toggleEquipment = (eq: EquipmentType) => {
    if (!editing) return
    const exists = editing.equipment.includes(eq)
    setEditing({
      ...editing,
      equipment: exists
        ? editing.equipment.filter((e) => e !== eq)
        : [...editing.equipment, eq],
    })
  }

  const handleSave = async () => {
    if (!editing || !editing.name.trim()) return
    const parseNums = (str: string) =>
      str
        .split(',')
        .map((s) => parseFloat(s.trim()))
        .filter((n) => !Number.isNaN(n) && n > 0)
        .sort((a, b) => a - b)

    const toSave: GymProfile = {
      ...editing,
      name: editing.name.trim(),
      customDumbbells: dumbbellInput ? parseNums(dumbbellInput) : editing.customDumbbells,
      customPlates: plateInput ? parseNums(plateInput) : editing.customPlates,
    }
    await saveGymProfile(toSave)
    if (!activeGymId) {
      setActiveGymId(toSave.id)
    }
    setEditing(null)
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 -ml-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Kembali"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="text-xl font-bold">Profil Gym</h1>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={startNew}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Gym</span>
          </button>
        )}
      </div>

      {editing ? (
        <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-4 space-y-4">
          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Nama Lokasi Gym
            </label>
            <input
              type="text"
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="Contoh: Home Gym Garasi"
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1.5">
              Tipe Gym
            </label>
            <div className="grid grid-cols-2 gap-2">
              {GYM_TYPES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setEditing({ ...editing, type: value })}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm font-medium min-h-[44px] ${
                    editing.type === value
                      ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                      : 'border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1.5">
              Checklist Peralatan Tersedia
            </label>
            <div className="grid grid-cols-2 gap-2">
              {EQUIPMENT_LIST.map(({ value, label }) => {
                const checked = editing.equipment.includes(value)
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => toggleEquipment(value)}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-medium min-h-[44px] ${
                      checked
                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                        : 'border-neutral-200 dark:border-neutral-800 text-neutral-500'
                    }`}
                  >
                    <span>{label}</span>
                    {checked && <Check className="w-3.5 h-3.5" />}
                  </button>
                )
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Berat Dumbbell Custom (kg, pisahkan koma)
            </label>
            <input
              type="text"
              value={dumbbellInput}
              onChange={(e) => setDumbbellInput(e.target.value)}
              placeholder="2.5, 5, 7.5, 10, 15, 20"
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500 mb-1">
              Berat Plat Beban Custom (kg, pisahkan koma)
            </label>
            <input
              type="text"
              value={plateInput}
              onChange={(e) => setPlateInput(e.target.value)}
              placeholder="1.25, 2.5, 5, 10, 20"
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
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
          {gymProfiles.map((gym) => {
            const isActive = gym.id === activeGymId
            return (
              <div
                key={gym.id}
                className={`p-4 rounded-2xl border transition-colors ${
                  isActive
                    ? 'bg-emerald-500/5 border-emerald-500/50'
                    : 'bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold">{gym.name}</h3>
                      {isActive && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-neutral-950 font-semibold">
                          Aktif
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-neutral-500 mt-0.5 capitalize">
                      {gym.type} · {gym.equipment.length} alat tersedia
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => setActiveGymId(gym.id)}
                        className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-medium min-h-[36px]"
                      >
                        Pakai
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => startEdit(gym)}
                      className="px-3 py-1.5 rounded-lg bg-neutral-100 dark:bg-neutral-800 text-xs font-medium min-h-[36px]"
                    >
                      Edit
                    </button>
                    {gymProfiles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => deleteGymProfile(gym.id)}
                        className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 min-w-[36px] min-h-[36px] flex items-center justify-center"
                        aria-label="Hapus gym"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
