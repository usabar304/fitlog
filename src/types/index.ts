export interface BaseEntity {
  id: string
  user_id: string | null
  created_at: string
  updated_at: string
  deleted_at: string | null
}

export type WeightUnit = 'kg' | 'lb'
export type ThemeMode = 'dark' | 'light'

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
  activeGymId: string | null
  defaultRestSeconds: number
}
