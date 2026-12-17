import { useMemo, useState } from 'react'
import { X, Disc } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { calculatePlatesPerSide, formatWeight, toKg } from '../lib/math'

interface PlateCalculatorModalProps {
  isOpen: boolean
  onClose: () => void
  initialTargetKg?: number
}

export function PlateCalculatorModal({
  isOpen,
  onClose,
  initialTargetKg = 60,
}: PlateCalculatorModalProps) {
  const gymProfiles = useAppStore((s) => s.gymProfiles)
  const settings = useAppStore((s) => s.settings)

  const activeGym = useMemo(
    () => gymProfiles.find((g) => g.id === settings.activeGymId) ?? null,
    [gymProfiles, settings.activeGymId]
  )

  const [targetInput, setTargetInput] = useState(() =>
    String(formatWeight(initialTargetKg, settings.unit))
  )
  const [barbellKg, setBarbellKg] = useState(20)

  const availablePlates = useMemo(() => {
    if (activeGym && activeGym.customPlates.length > 0) {
      return activeGym.customPlates
    }
    return [20, 15, 10, 5, 2.5, 1.25]
  }, [activeGym])

  const result = useMemo(() => {
    const val = parseFloat(targetInput)
    const targetKg = Number.isNaN(val) ? 0 : toKg(val, settings.unit)
    return calculatePlatesPerSide(targetKg, barbellKg, availablePlates)
  }, [targetInput, barbellKg, availablePlates, settings.unit])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs">
      <div className="w-full max-w-md bg-white dark:bg-neutral-900 rounded-t-2xl sm:rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Disc className="w-5 h-5 text-emerald-500" />
            <h2 className="font-semibold text-base">Kalkulator Piring Barbel</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-neutral-500 mb-1">
              Target Beban ({settings.unit})
            </label>
            <input
              type="number"
              inputMode="decimal"
              value={targetInput}
              onChange={(e) => setTargetInput(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block text-xs text-neutral-500 mb-1">
              Berat Barbel (kg)
            </label>
            <select
              value={barbellKg}
              onChange={(e) => setBarbellKg(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm font-semibold"
            >
              <option value={20}>20 kg (Olympic)</option>
              <option value={15}>15 kg (Women/Tech)</option>
              <option value={10}>10 kg (EZ/Standard)</option>
            </select>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 space-y-2">
          <div className="flex items-center justify-between text-xs text-neutral-500">
            <span>Piring per Sisi ({activeGym?.name ?? 'Default'}):</span>
            <span className="font-semibold text-emerald-500">
              Total: {formatWeight(result.achievedKg, settings.unit)}{' '}
              {settings.unit}
            </span>
          </div>

          {result.perSide.length === 0 ? (
            <p className="text-xs text-neutral-500 py-2">
              Hanya barbel kosong ({barbellKg} kg).
            </p>
          ) : (
            <div className="flex flex-wrap gap-2 pt-1">
              {result.perSide.map((p) => (
                <div
                  key={p.plateKg}
                  className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-bold text-emerald-500"
                >
                  {p.countPerSide}× {p.plateKg} kg
                </div>
              ))}
            </div>
          )}

          {result.remainderKg > 0 && (
            <p className="text-[11px] text-amber-500">
              Sisa tidak tercapai: {result.remainderKg} kg (piring tidak tersedia)
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
