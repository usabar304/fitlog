import { useMemo, useState } from 'react'
import { Plus, Trash2, Search, X, Scale, Calculator, Utensils, ScanBarcode } from 'lucide-react'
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
import { FoodScanner } from '../components/FoodScanner'
import { createId, nowISO } from '../lib/db'
import {
  calculateMacroTargets,
  computeWeightMovingAverage,
} from '../lib/nutrition'
import { formatWeight, toKg } from '../lib/math'
import type {
  ActivityLevel,
  BiologicalSex,
  DietGoalType,
  FoodItem,
  MealType,
} from '../types'

const MEAL_SECTIONS: { type: MealType; label: string }[] = [
  { type: 'breakfast', label: 'Sarapan' },
  { type: 'lunch', label: 'Makan Siang' },
  { type: 'dinner', label: 'Makan Malam' },
  { type: 'snack', label: 'Camilan' },
]

export function NutritionPage() {
  const {
    foodItems,
    mealLogs,
    nutritionGoal,
    weightLogs,
    settings,
    addFoodItem,
    addMealLog,
    deleteMealLog,
    saveNutritionGoal,
    addWeightLog,
    deleteWeightLog,
  } = useAppStore()

  const [tab, setTab] = useState<'log' | 'calculator' | 'weight'>('log')
  const [selectedDate, setSelectedDate] = useState(() =>
    new Date().toISOString().slice(0, 10)
  )

  // Food Picker Modal State
  const [addingMealType, setAddingMealType] = useState<MealType | null>(null)
  const [foodQuery, setFoodQuery] = useState('')
  const [quickCals, setQuickCals] = useState('')
  const [customMode, setCustomMode] = useState(false)
  const [barcodeInput, setBarcodeInput] = useState('')
  const [barcodeStatus, setBarcodeStatus] = useState<string | null>(null)
  const [customFood, setCustomFood] = useState({
    name: '',
    servingLabel: '1 porsi',
    calories: '',
    protein: '',
    carbs: '',
    fat: '',
  })

  // Calculator State
  const [sex, setSex] = useState<BiologicalSex>(nutritionGoal?.sex ?? 'male')
  const [age, setAge] = useState(String(nutritionGoal?.age ?? 25))
  const [heightCm, setHeightCm] = useState(
    String(nutritionGoal?.heightCm ?? 170)
  )
  const [weightKg, setWeightKg] = useState(
    String(nutritionGoal?.weightKg ?? 70)
  )
  const [activity, setActivity] = useState<ActivityLevel>(
    nutritionGoal?.activityLevel ?? 'moderate'
  )
  const [goalType, setGoalType] = useState<DietGoalType>(
    nutritionGoal?.goalType ?? 'cut'
  )

  // Weight Log State
  const [weightInput, setWeightInput] = useState('')

  const dayLogs = useMemo(
    () => mealLogs.filter((m) => m.date === selectedDate),
    [mealLogs, selectedDate]
  )

  const totals = useMemo(
    () =>
      dayLogs.reduce(
        (acc, m) => ({
          calories: acc.calories + m.calories,
          protein: acc.protein + m.protein,
          carbs: acc.carbs + m.carbs,
          fat: acc.fat + m.fat,
        }),
        { calories: 0, protein: 0, carbs: 0, fat: 0 }
      ),
    [dayLogs]
  )

  const targetCal = nutritionGoal?.targetCalories ?? 2000
  const targetP = nutritionGoal?.targetProtein ?? 140
  const targetC = nutritionGoal?.targetCarbs ?? 200
  const targetF = nutritionGoal?.targetFat ?? 60

  const filteredFoods = useMemo(() => {
    const q = foodQuery.trim().toLowerCase()
    return foodItems.filter((f) => !q || f.name.toLowerCase().includes(q))
  }, [foodItems, foodQuery])

  const calcPreview = useMemo(
    () =>
      calculateMacroTargets(
        sex,
        parseFloat(weightKg) || 70,
        parseFloat(heightCm) || 170,
        parseInt(age, 10) || 25,
        activity,
        goalType
      ),
    [sex, weightKg, heightCm, age, activity, goalType]
  )

  const weightChartData = useMemo(
    () =>
      computeWeightMovingAverage(weightLogs).map((pt) => ({
        ...pt,
        weight: formatWeight(pt.weight, settings.unit),
        movingAvg7d: formatWeight(pt.movingAvg7d, settings.unit),
      })),
    [weightLogs, settings.unit]
  )

  const handleLogFood = async (food: FoodItem) => {
    if (!addingMealType) return
    const ts = nowISO()
    await addMealLog({
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      date: selectedDate,
      mealType: addingMealType,
      foodName: food.name,
      servings: 1,
      calories: food.calories,
      protein: food.protein,
      carbs: food.carbs,
      fat: food.fat,
    })
    setAddingMealType(null)
    setFoodQuery('')
  }

  const handleQuickAdd = async () => {
    const cals = parseFloat(quickCals)
    if (!addingMealType || Number.isNaN(cals) || cals <= 0) return
    const ts = nowISO()
    await addMealLog({
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      date: selectedDate,
      mealType: addingMealType,
      foodName: 'Quick Add Kalori',
      servings: 1,
      calories: Math.round(cals),
      protein: 0,
      carbs: 0,
      fat: 0,
    })
    setQuickCals('')
    setAddingMealType(null)
  }

  const handleBarcodeLookup = async () => {
    const code = barcodeInput.trim()
    if (!code) return
    if (!navigator.onLine) {
      setBarcodeStatus('Offline: gunakan Tambah Custom untuk input manual.')
      setCustomMode(true)
      return
    }
    setBarcodeStatus('Mencari di Open Food Facts...')
    try {
      const res = await fetch(
        `https://world.openfoodfacts.org/api/v0/product/${encodeURIComponent(code)}.json`
      )
      const data = (await res.json()) as {
        status?: number
        product?: {
          product_name?: string
          nutriments?: Record<string, number>
        }
      }
      if (data.status === 1 && data.product) {
        const n = data.product.nutriments ?? {}
        const ts = nowISO()
        const item: FoodItem = {
          id: createId(),
          user_id: null,
          created_at: ts,
          updated_at: ts,
          deleted_at: null,
          name: data.product.product_name || `Produk ${code}`,
          servingLabel: '100g',
          calories: Math.round(n['energy-kcal_100g'] ?? 0),
          protein: Math.round((n.proteins_100g ?? 0) * 10) / 10,
          carbs: Math.round((n.carbohydrates_100g ?? 0) * 10) / 10,
          fat: Math.round((n.fat_100g ?? 0) * 10) / 10,
          isCustom: true,
        }
        await addFoodItem(item)
        await handleLogFood(item)
        setBarcodeInput('')
        setBarcodeStatus(null)
      } else {
        setBarcodeStatus('Produk tidak ditemukan. Silakan tambah manual.')
        setCustomMode(true)
      }
    } catch {
      setBarcodeStatus('Gagal menghubungi Open Food Facts. Gunakan input manual.')
      setCustomMode(true)
    }
  }

  const handleSaveCustomFood = async () => {
    if (!customFood.name.trim()) return
    const ts = nowISO()
    const newFood: FoodItem = {
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: customFood.name.trim(),
      servingLabel: customFood.servingLabel || '1 porsi',
      calories: parseFloat(customFood.calories) || 0,
      protein: parseFloat(customFood.protein) || 0,
      carbs: parseFloat(customFood.carbs) || 0,
      fat: parseFloat(customFood.fat) || 0,
      isCustom: true,
    }
    await addFoodItem(newFood)
    await handleLogFood(newFood)
    setCustomMode(false)
    setCustomFood({
      name: '',
      servingLabel: '1 porsi',
      calories: '',
      protein: '',
      carbs: '',
      fat: '',
    })
  }

  const handleSaveGoal = async () => {
    const ts = nowISO()
    await saveNutritionGoal({
      id: nutritionGoal?.id ?? createId(),
      user_id: null,
      created_at: nutritionGoal?.created_at ?? ts,
      updated_at: ts,
      deleted_at: null,
      sex,
      age: parseInt(age, 10) || 25,
      heightCm: parseFloat(heightCm) || 170,
      weightKg: parseFloat(weightKg) || 70,
      activityLevel: activity,
      goalType,
      targetCalories: calcPreview.targetCalories,
      targetProtein: calcPreview.targetProtein,
      targetCarbs: calcPreview.targetCarbs,
      targetFat: calcPreview.targetFat,
    })
    setTab('log')
  }

  const handleAddWeight = async () => {
    const val = parseFloat(weightInput)
    if (Number.isNaN(val) || val <= 0) return
    const ts = nowISO()
    await addWeightLog({
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      date: selectedDate,
      weightKg: toKg(val, settings.unit),
    })
    setWeightInput('')
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Kalori & Nutrisi</h1>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => setSelectedDate(e.target.value)}
          className="px-2.5 py-1.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs font-medium"
        />
      </div>

      {/* Sub-tabs */}
      <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
        <button
          type="button"
          onClick={() => setTab('log')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
            tab === 'log'
              ? 'bg-emerald-500 text-neutral-950'
              : 'text-neutral-500'
          }`}
        >
          <Utensils className="w-3.5 h-3.5" />
          <span>Harian</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('calculator')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
            tab === 'calculator'
              ? 'bg-emerald-500 text-neutral-950'
              : 'text-neutral-500'
          }`}
        >
          <Calculator className="w-3.5 h-3.5" />
          <span>Target</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('weight')}
          className={`flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold min-h-[40px] ${
            tab === 'weight'
              ? 'bg-emerald-500 text-neutral-950'
              : 'text-neutral-500'
          }`}
        >
          <Scale className="w-3.5 h-3.5" />
          <span>Berat</span>
        </button>
      </div>

      {tab === 'log' && (
        <div className="space-y-4">
          <FoodScanner targetDate={selectedDate} />

          {/* Summary Card */}
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
            <div className="flex items-baseline justify-between">
              <div>
                <span className="text-2xl font-bold tabular-nums text-emerald-500">
                  {Math.round(totals.calories)}
                </span>
                <span className="text-xs text-neutral-500">
                  {' '}
                  / {targetCal} kcal
                </span>
              </div>
              <span className="text-xs font-medium text-neutral-500">
                Sisa: {Math.max(0, targetCal - Math.round(totals.calories))} kcal
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 transition-all"
                style={{
                  width: `${Math.min(100, (totals.calories / targetCal) * 100)}%`,
                }}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              {[
                { label: 'Protein', val: totals.protein, max: targetP, color: 'bg-blue-500' },
                { label: 'Karbo', val: totals.carbs, max: targetC, color: 'bg-amber-500' },
                { label: 'Lemak', val: totals.fat, max: targetF, color: 'bg-rose-500' },
              ].map((m) => (
                <div key={m.label} className="space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-neutral-500">{m.label}</span>
                    <span className="font-semibold">
                      {Math.round(m.val)}/{m.max}g
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-neutral-100 dark:bg-neutral-800 overflow-hidden">
                    <div
                      className={`h-full ${m.color}`}
                      style={{
                        width: `${Math.min(100, (m.val / Math.max(1, m.max)) * 100)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Meal Sections */}
          {MEAL_SECTIONS.map(({ type, label }) => {
            const items = dayLogs.filter((l) => l.mealType === type)
            const secCals = items.reduce((s, i) => s + i.calories, 0)
            return (
              <div
                key={type}
                className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-sm">{label}</h3>
                    <p className="text-[11px] text-neutral-500">
                      {Math.round(secCals)} kcal
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAddingMealType(type)}
                    className="p-2 rounded-xl bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25 min-w-[40px] min-h-[40px] flex items-center justify-center"
                    aria-label={`Tambah ${label}`}
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                {items.length > 0 && (
                  <div className="space-y-1.5 pt-1 border-t border-neutral-100 dark:border-neutral-800">
                    {items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs py-1"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="font-medium truncate">
                            {item.foodName}
                          </div>
                          <div className="text-[11px] text-neutral-500">
                            {Math.round(item.calories)} kcal · P:{item.protein}g
                            · C:{item.carbs}g · F:{item.fat}g
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteMealLog(item.id)}
                          className="p-1.5 text-neutral-400 hover:text-red-500"
                          aria-label="Hapus makanan"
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

      {tab === 'calculator' && (
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-neutral-500 mb-1">
                Jenis Kelamin
              </label>
              <select
                value={sex}
                onChange={(e) => setSex(e.target.value as BiologicalSex)}
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
              >
                <option value="male">Pria</option>
                <option value="female">Wanita</option>
              </select>
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">
                Usia (tahun)
              </label>
              <input
                type="number"
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">
                Tinggi (cm)
              </label>
              <input
                type="number"
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs text-neutral-500 mb-1">
                Berat (kg)
              </label>
              <input
                type="number"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs text-neutral-500 mb-1">
              Tingkat Aktivitas
            </label>
            <select
              value={activity}
              onChange={(e) => setActivity(e.target.value as ActivityLevel)}
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
            >
              <option value="sedentary">Sedentary (Jarang olahraga)</option>
              <option value="light">Ringan (1-3x/minggu)</option>
              <option value="moderate">Sedang (3-5x/minggu)</option>
              <option value="active">Aktif (6-7x/minggu)</option>
              <option value="very_active">Sangat Aktif (2x/hari)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs text-neutral-500 mb-1">
              Tujuan
            </label>
            <select
              value={goalType}
              onChange={(e) => setGoalType(e.target.value as DietGoalType)}
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
            >
              <option value="cut">Cut / Defisit (-400 kcal)</option>
              <option value="maintain">Maintain (0 kcal)</option>
              <option value="lean_bulk">Lean Bulk (+250 kcal)</option>
              <option value="bulk">Bulk (+450 kcal)</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 space-y-1 text-xs">
            <div className="flex justify-between">
              <span>BMR (Mifflin-St Jeor):</span>
              <strong>{calcPreview.bmr} kcal</strong>
            </div>
            <div className="flex justify-between">
              <span>TDEE:</span>
              <strong>{calcPreview.tdee} kcal</strong>
            </div>
            <div className="flex justify-between text-emerald-500 font-bold text-sm pt-1">
              <span>Target Harian:</span>
              <span>{calcPreview.targetCalories} kcal</span>
            </div>
            <div className="text-neutral-500 pt-1">
              Makro: P {calcPreview.targetProtein}g · C {calcPreview.targetCarbs}g
              · F {calcPreview.targetFat}g
            </div>
          </div>

          <p className="text-[11px] text-neutral-500">
            *Angka ini adalah panduan umum (batas aman min. 1.200 kcal wanita /
            1.500 kcal pria), bukan nasihat medis.
          </p>

          <button
            type="button"
            onClick={handleSaveGoal}
            className="w-full py-3 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
          >
            Simpan Target Kalori
          </button>
        </div>
      )}

      {tab === 'weight' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex gap-2">
            <input
              type="number"
              step="0.1"
              value={weightInput}
              onChange={(e) => setWeightInput(e.target.value)}
              placeholder={`Berat (${settings.unit})`}
              className="flex-1 px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
            />
            <button
              type="button"
              onClick={handleAddWeight}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
            >
              Catat
            </button>
          </div>

          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800">
            <h2 className="text-sm font-semibold mb-3">
              Tren Berat Badan & Rata-rata 7 Hari ({settings.unit})
            </h2>
            {weightChartData.length === 0 ? (
              <p className="text-xs text-neutral-500 py-8 text-center">
                Belum ada catatan berat badan.
              </p>
            ) : (
              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={weightChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#262626" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis
                      domain={['auto', 'auto']}
                      tick={{ fontSize: 11 }}
                      width={40}
                    />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="weight"
                      name="Berat"
                      stroke="#737373"
                      strokeWidth={1.5}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="movingAvg7d"
                      name="Rata-rata 7h"
                      stroke="#10b981"
                      strokeWidth={2.5}
                      dot={false}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          <div className="space-y-2">
            {weightLogs.slice(0, 10).map((w) => (
              <div
                key={w.id}
                className="px-4 py-2.5 rounded-xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 flex items-center justify-between text-sm"
              >
                <span className="text-xs text-neutral-500">{w.date}</span>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">
                    {formatWeight(w.weightKg, settings.unit)} {settings.unit}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteWeightLog(w.id)}
                    className="text-neutral-400 hover:text-red-500"
                    aria-label="Hapus berat"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Food Picker Modal */}
      {addingMealType && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs">
          <div className="w-full max-w-lg bg-white dark:bg-neutral-900 rounded-t-2xl sm:rounded-2xl border border-neutral-200 dark:border-neutral-800 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
              <h2 className="font-semibold text-sm">Tambah Makanan</h2>
              <button
                type="button"
                onClick={() => {
                  setAddingMealType(null)
                  setCustomMode(false)
                }}
                className="p-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 space-y-3 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  value={barcodeInput}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  placeholder="Scan / ketik barcode (Open Food Facts)..."
                  className="flex-1 px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
                />
                <button
                  type="button"
                  onClick={handleBarcodeLookup}
                  className="flex items-center gap-1 px-3 py-2 rounded-xl bg-neutral-800 text-neutral-100 font-semibold text-xs"
                >
                  <ScanBarcode className="w-3.5 h-3.5" />
                  <span>Cari</span>
                </button>
              </div>
              {barcodeStatus && (
                <p className="text-[11px] text-amber-500">{barcodeStatus}</p>
              )}

              <div className="flex gap-2">
                <input
                  type="number"
                  value={quickCals}
                  onChange={(e) => setQuickCals(e.target.value)}
                  placeholder="Quick Add kcal..."
                  className="flex-1 px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
                />
                <button
                  type="button"
                  onClick={handleQuickAdd}
                  className="px-3 py-2 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-xs"
                >
                  Quick Add
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                  <input
                    type="text"
                    value={foodQuery}
                    onChange={(e) => setFoodQuery(e.target.value)}
                    placeholder="Cari nasi, ayam, tempe, whey..."
                    className="w-full pl-9 pr-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setCustomMode(!customMode)}
                  className="px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-xs font-medium"
                >
                  {customMode ? 'Daftar' : '+ Custom'}
                </button>
              </div>
            </div>

            <div className="overflow-y-auto p-4 space-y-2 flex-1">
              {customMode ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={customFood.name}
                    onChange={(e) =>
                      setCustomFood({ ...customFood, name: e.target.value })
                    }
                    placeholder="Nama makanan"
                    className="w-full px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="number"
                      value={customFood.calories}
                      onChange={(e) =>
                        setCustomFood({ ...customFood, calories: e.target.value })
                      }
                      placeholder="Kalori (kcal)"
                      className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
                    />
                    <input
                      type="number"
                      value={customFood.protein}
                      onChange={(e) =>
                        setCustomFood({ ...customFood, protein: e.target.value })
                      }
                      placeholder="Protein (g)"
                      className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
                    />
                    <input
                      type="number"
                      value={customFood.carbs}
                      onChange={(e) =>
                        setCustomFood({ ...customFood, carbs: e.target.value })
                      }
                      placeholder="Karbo (g)"
                      className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
                    />
                    <input
                      type="number"
                      value={customFood.fat}
                      onChange={(e) =>
                        setCustomFood({ ...customFood, fat: e.target.value })
                      }
                      placeholder="Lemak (g)"
                      className="px-3 py-2 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleSaveCustomFood}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm"
                  >
                    Simpan & Catat
                  </button>
                </div>
              ) : (
                filteredFoods.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleLogFood(f)}
                    className="w-full text-left p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 hover:bg-neutral-100 dark:hover:bg-neutral-800 flex items-center justify-between"
                  >
                    <div>
                      <div className="text-sm font-medium">{f.name}</div>
                      <div className="text-[11px] text-neutral-500">
                        {f.servingLabel} · P:{f.protein}g C:{f.carbs}g F:{f.fat}g
                      </div>
                    </div>
                    <span className="text-xs font-bold text-emerald-500">
                      {f.calories} kcal
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
