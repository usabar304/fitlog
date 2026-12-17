import type {
  ActivityLevel,
  BiologicalSex,
  DietGoalType,
  WeightLog,
} from '../types'

const ACTIVITY_MULTIPLIERS: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
}

const GOAL_CALORIE_OFFSET: Record<DietGoalType, number> = {
  cut: -400,
  maintain: 0,
  lean_bulk: 250,
  bulk: 450,
}

/**
 * Mifflin-St Jeor BMR equation.
 */
export function calculateBMR(
  sex: BiologicalSex,
  weightKg: number,
  heightCm: number,
  age: number
): number {
  const base = 10 * weightKg + 6.25 * heightCm - 5 * age
  return Math.round(sex === 'male' ? base + 5 : base - 161)
}

export function calculateTDEE(bmr: number, activity: ActivityLevel): number {
  return Math.round(bmr * ACTIVITY_MULTIPLIERS[activity])
}

export function calculateMacroTargets(
  sex: BiologicalSex,
  weightKg: number,
  heightCm: number,
  age: number,
  activity: ActivityLevel,
  goalType: DietGoalType
): {
  bmr: number
  tdee: number
  targetCalories: number
  targetProtein: number
  targetCarbs: number
  targetFat: number
} {
  const bmr = calculateBMR(sex, weightKg, heightCm, age)
  const tdee = calculateTDEE(bmr, activity)
  const rawCalories = tdee + GOAL_CALORIE_OFFSET[goalType]
  const minSafe = sex === 'female' ? 1200 : 1500
  const targetCalories = Math.max(minSafe, rawCalories)

  // Protein ~2.0g/kg, Fat 25% of calories, Carbs remainder
  const targetProtein = Math.round(weightKg * 2.0)
  const targetFat = Math.round((targetCalories * 0.25) / 9)
  const remainingCals = Math.max(
    0,
    targetCalories - targetProtein * 4 - targetFat * 9
  )
  const targetCarbs = Math.round(remainingCals / 4)

  return {
    bmr,
    tdee,
    targetCalories,
    targetProtein,
    targetCarbs,
    targetFat,
  }
}

export interface WeightChartPoint {
  date: string
  weight: number
  movingAvg7d: number
}

export function computeWeightMovingAverage(
  logs: WeightLog[]
): WeightChartPoint[] {
  const sorted = [...logs]
    .filter((l) => !l.deleted_at)
    .sort((a, b) => a.date.localeCompare(b.date))

  return sorted.map((item, idx) => {
    const start = Math.max(0, idx - 6)
    const slice = sorted.slice(start, idx + 1)
    const avg =
      slice.reduce((sum, x) => sum + x.weightKg, 0) / slice.length
    return {
      date: item.date.slice(5), // MM-DD
      weight: Math.round(item.weightKg * 10) / 10,
      movingAvg7d: Math.round(avg * 10) / 10,
    }
  })
}
