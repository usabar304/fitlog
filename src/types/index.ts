export interface BaseEntity {
  id: string
  user_id: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export type WeightUnit = 'kg' | 'lb'
export type ThemeMode = 'dark' | 'light'
export type Language = 'id' | 'en'

export type GymType = 'home' | 'commercial' | 'hotel' | 'outdoor'

export type EquipmentType =
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'machine'
  | 'bodyweight'
  | 'kettlebell'
  | 'pullup_bar'
  | 'bench'
  | 'rack'
  | 'bands'
  | 'ez_bar'
  | 'smith_machine'
  | 'other'

export interface GymProfile extends BaseEntity {
  name: string
  type: GymType
  equipment: EquipmentType[]
  customDumbbells: number[] // in kg
  customPlates: number[] // in kg
}

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'core'
  | 'full_body'

export interface Exercise extends BaseEntity {
  name: string
  muscleGroup: MuscleGroup
  secondaryMuscles: MuscleGroup[]
  equipment: EquipmentType[]
  isCustom: boolean
  notes?: string
  substitutes?: string[] // exercise ids or names
}

export interface RoutineExercise {
  id: string
  exerciseId: string
  targetSets: number
  targetRepsMin: number
  targetRepsMax: number
  restSeconds: number
  notes?: string
}

export interface Routine extends BaseEntity {
  name: string
  description?: string
  exercises: RoutineExercise[]
}

export type SetType = 'normal' | 'warmup' | 'drop' | 'failure'

export interface WorkoutSet {
  id: string
  setNumber: number
  type: SetType
  weight: number // stored in kg internally
  reps: number
  rpe?: number | null
  completed: boolean
  isWeightPR?: boolean
  is1RMPR?: boolean
}

export interface WorkoutExercise {
  id: string
  exerciseId: string
  sets: WorkoutSet[]
  restSeconds: number
  notes?: string
}

export type WorkoutStatus = 'active' | 'completed'

export interface WorkoutSession extends BaseEntity {
  name: string
  routineId: string | null
  gymProfileId: string | null
  startedAt: string
  endedAt: string | null
  status: WorkoutStatus
  exercises: WorkoutExercise[]
  notes?: string
  totalVolumeKg: number
}

export type SyncEntityName =
  | 'gymProfiles'
  | 'exercises'
  | 'routines'
  | 'workoutSessions'
  | 'foodItems'
  | 'mealLogs'
  | 'nutritionGoals'
  | 'weightLogs'
  | 'bodyMeasurements'
  | 'progressPhotos'
  | 'cardioSessions'

export interface SyncOutboxItem {
  id: string
  entity: SyncEntityName
  entity_id: string
  action: 'upsert' | 'delete'
  payload: unknown
  created_at: string
}

export interface AppSettings {
  theme: ThemeMode
  unit: WeightUnit
  language: Language
  activeGymId: string | null
  defaultRestSeconds: number
}

export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack'
export type BiologicalSex = 'male' | 'female'
export type ActivityLevel =
  | 'sedentary'
  | 'light'
  | 'moderate'
  | 'active'
  | 'very_active'
export type DietGoalType = 'cut' | 'maintain' | 'lean_bulk' | 'bulk'

export interface FoodItem extends BaseEntity {
  name: string
  servingLabel: string // e.g., "100g", "1 porsi", "1 scoop"
  calories: number
  protein: number
  carbs: number
  fat: number
  isCustom: boolean
}

export interface MealLog extends BaseEntity {
  date: string // YYYY-MM-DD
  mealType: MealType
  foodName: string
  servings: number
  calories: number
  protein: number
  carbs: number
  fat: number
}

export interface NutritionGoal extends BaseEntity {
  sex: BiologicalSex
  age: number
  heightCm: number
  weightKg: number
  activityLevel: ActivityLevel
  goalType: DietGoalType
  targetCalories: number
  targetProtein: number
  targetCarbs: number
  targetFat: number
}

export interface WeightLog extends BaseEntity {
  date: string // YYYY-MM-DD
  weightKg: number
}

export interface BodyMeasurement extends BaseEntity {
  date: string // YYYY-MM-DD
  chestCm?: number | null
  waistCm?: number | null
  hipsCm?: number | null
  armsCm?: number | null
  thighsCm?: number | null
  shouldersCm?: number | null
}

export type PhotoAngle = 'front' | 'side' | 'back'

export interface ProgressPhoto extends BaseEntity {
  date: string // YYYY-MM-DD
  angle: PhotoAngle
  dataUrl: string // compressed JPEG base64
  notes?: string
}

export type CardioType = 'running' | 'cycling' | 'walking' | 'hiit' | 'rowing' | 'swimming'

export interface CardioSession extends BaseEntity {
  date: string // YYYY-MM-DD
  type: CardioType
  durationMinutes: number
  distanceKm?: number | null
  caloriesBurned: number
  notes?: string
}
