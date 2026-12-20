import { create } from 'zustand'
import type { User } from '@supabase/supabase-js'
import {
  createId,
  getAllActive,
  nowISO,
  requestPersistentStorage,
  softDeleteEntity,
  upsertEntity,
} from '../lib/db'
import {
  calculateSessionVolume,
  estimate1RM,
  generateWarmupSets,
  getExercisePRs,
  getPreviousSetsForExercise,
} from '../lib/math'
import { seedInitialData } from '../lib/seed'
import { seedInitialFoods } from '../lib/seedFoods'
import type { CuttingPresetDay } from '../lib/cuttingPresets'
import { supabase } from '../lib/supabase'
import {
  getLastSyncAt,
  migrateLocalDataToUser,
  pushOutbox,
  syncWithCloud,
} from '../lib/sync'
import type {
  AppSettings,
  BodyMeasurement,
  CardioSession,
  Exercise,
  FoodItem,
  GymProfile,
  Language,
  MealLog,
  NutritionGoal,
  ProgressPhoto,
  Routine,
  SetType,
  ThemeMode,
  WeightLog,
  WeightUnit,
  WorkoutExercise,
  WorkoutSession,
  WorkoutSet,
} from '../types'

const SETTINGS_KEY = 'fitlog-settings-v1'

function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<AppSettings>
      return {
        theme: parsed.theme === 'light' ? 'light' : 'dark',
        unit: parsed.unit === 'lb' ? 'lb' : 'kg',
        language: parsed.language === 'en' ? 'en' : 'id',
        activeGymId: parsed.activeGymId ?? null,
        defaultRestSeconds: parsed.defaultRestSeconds ?? 90,
      }
    }
  } catch {
    // ignore
  }
  return {
    theme: 'dark',
    unit: 'kg',
    language: 'id',
    activeGymId: null,
    defaultRestSeconds: 90,
  }
}

function saveSettings(settings: AppSettings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  } catch {
    // ignore
  }
}

export type SyncStatus = 'synced' | 'syncing' | 'offline'

interface AppState {
  initialized: boolean
  isPersisted: boolean
  user: User | null
  syncStatus: SyncStatus
  lastSyncAt: string | null
  settings: AppSettings
  gymProfiles: GymProfile[]
  exercises: Exercise[]
  routines: Routine[]
  sessions: WorkoutSession[]
  activeWorkout: WorkoutSession | null
  foodItems: FoodItem[]
  mealLogs: MealLog[]
  nutritionGoal: NutritionGoal | null
  weightLogs: WeightLog[]
  bodyMeasurements: BodyMeasurement[]
  progressPhotos: ProgressPhoto[]
  cardioSessions: CardioSession[]

  init: () => Promise<void>
  triggerSync: () => Promise<void>
  signOut: () => Promise<void>
  setTheme: (theme: ThemeMode) => void
  setUnit: (unit: WeightUnit) => void
  setLanguage: (language: Language) => void
  setActiveGymId: (gymId: string | null) => void

  // Gym Profiles
  saveGymProfile: (gym: GymProfile) => Promise<void>
  deleteGymProfile: (id: string) => Promise<void>

  // Exercises
  saveExercise: (exercise: Exercise) => Promise<void>
  deleteExercise: (id: string) => Promise<void>

  // Routines
  saveRoutine: (routine: Routine) => Promise<void>
  duplicateRoutine: (id: string) => Promise<void>
  deleteRoutine: (id: string) => Promise<void>

  // Active Workout
  startWorkout: (routine?: Routine | null) => Promise<void>
  startPresetWorkout: (preset: CuttingPresetDay) => Promise<void>
  updateActiveWorkoutMeta: (patch: Partial<Pick<WorkoutSession, 'name' | 'notes' | 'gymProfileId'>>) => Promise<void>
  addExerciseToWorkout: (exerciseId: string) => Promise<void>
  replaceExerciseInWorkout: (workoutExerciseId: string, newExerciseId: string) => Promise<void>
  removeExerciseFromWorkout: (workoutExerciseId: string) => Promise<void>
  addSetToExercise: (workoutExerciseId: string) => Promise<void>
  prependWarmupSets: (workoutExerciseId: string, workingWeightKg: number) => Promise<void>
  updateSet: (
    workoutExerciseId: string,
    setId: string,
    patch: Partial<WorkoutSet>
  ) => Promise<{ hitWeightPR: boolean; hit1RMPR: boolean }>
  removeSet: (workoutExerciseId: string, setId: string) => Promise<void>
  finishWorkout: () => Promise<void>
  discardWorkout: () => Promise<void>

  // History
  updateCompletedSession: (session: WorkoutSession) => Promise<void>
  deleteSession: (id: string) => Promise<void>
  refreshAll: () => Promise<void>

  // Nutrition & Weight
  addFoodItem: (food: FoodItem) => Promise<void>
  addMealLog: (log: MealLog) => Promise<void>
  deleteMealLog: (id: string) => Promise<void>
  saveNutritionGoal: (goal: NutritionGoal) => Promise<void>
  addWeightLog: (log: WeightLog) => Promise<void>
  deleteWeightLog: (id: string) => Promise<void>

  // Body, Photos & Cardio
  addBodyMeasurement: (m: BodyMeasurement) => Promise<void>
  deleteBodyMeasurement: (id: string) => Promise<void>
  addProgressPhoto: (p: ProgressPhoto) => Promise<void>
  deleteProgressPhoto: (id: string) => Promise<void>
  addCardioSession: (c: CardioSession) => Promise<void>
  deleteCardioSession: (id: string) => Promise<void>
}

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  isPersisted: false,
  user: null,
  syncStatus: typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'synced',
  lastSyncAt: getLastSyncAt(),
  settings: loadSettings(),
  gymProfiles: [],
  exercises: [],
  routines: [],
  sessions: [],
  activeWorkout: null,
  foodItems: [],
  mealLogs: [],
  nutritionGoal: null,
  weightLogs: [],
  bodyMeasurements: [],
  progressPhotos: [],
  cardioSessions: [],

  init: async () => {
    if (get().initialized) return
    const persisted = await requestPersistentStorage()
    await seedInitialData()
    await seedInitialFoods()
    await get().refreshAll()

    const { gymProfiles, settings } = get()
    if (!settings.activeGymId && gymProfiles.length > 0) {
      const nextSettings = { ...settings, activeGymId: gymProfiles[0].id }
      saveSettings(nextSettings)
      set({ settings: nextSettings })
    }

    // Apply theme class
    const currentTheme = get().settings.theme
    document.documentElement.classList.toggle('dark', currentTheme === 'dark')

    // Online/Offline listeners
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        set({ syncStatus: 'synced' })
        void get().triggerSync()
      })
      window.addEventListener('offline', () => {
        set({ syncStatus: 'offline' })
      })
    }

    // Supabase Auth listener
    if (supabase) {
      const { data } = await supabase.auth.getSession()
      const initialUser = data.session?.user ?? null
      set({ user: initialUser })
      if (initialUser && navigator.onLine) {
        void (async () => {
          set({ syncStatus: 'syncing' })
          try {
            await migrateLocalDataToUser(initialUser.id)
            await get().refreshAll()
            set({ syncStatus: 'synced', lastSyncAt: getLastSyncAt() })
          } catch {
            set({ syncStatus: navigator.onLine ? 'synced' : 'offline' })
          }
        })()
      }

      supabase.auth.onAuthStateChange((_event, session) => {
        const nextUser = session?.user ?? null
        const prevUser = get().user
        set({ user: nextUser })
        if (nextUser && nextUser.id !== prevUser?.id && navigator.onLine) {
          void (async () => {
            set({ syncStatus: 'syncing' })
            try {
              await migrateLocalDataToUser(nextUser.id)
              await get().refreshAll()
              set({ syncStatus: 'synced', lastSyncAt: getLastSyncAt() })
            } catch {
              set({ syncStatus: navigator.onLine ? 'synced' : 'offline' })
            }
          })()
        }
      })
    }

    set({ initialized: true, isPersisted: persisted })
  },

  triggerSync: async () => {
    const { user } = get()
    if (!user || !supabase) return
    if (!navigator.onLine) {
      set({ syncStatus: 'offline' })
      return
    }
    set({ syncStatus: 'syncing' })
    try {
      await syncWithCloud(user.id)
      await get().refreshAll()
      set({ syncStatus: 'synced', lastSyncAt: getLastSyncAt() })
    } catch {
      set({ syncStatus: navigator.onLine ? 'synced' : 'offline' })
    }
  },

  signOut: async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    set({ user: null })
  },

  refreshAll: async () => {
    const [
      gymProfiles,
      exercises,
      routines,
      allSessions,
      foodItems,
      mealLogs,
      nutritionGoals,
      weightLogs,
      bodyMeasurements,
      progressPhotos,
      cardioSessions,
    ] = await Promise.all([
      getAllActive<GymProfile>('gymProfiles'),
      getAllActive<Exercise>('exercises'),
      getAllActive<Routine>('routines'),
      getAllActive<WorkoutSession>('workoutSessions'),
      getAllActive<FoodItem>('foodItems'),
      getAllActive<MealLog>('mealLogs'),
      getAllActive<NutritionGoal>('nutritionGoals'),
      getAllActive<WeightLog>('weightLogs'),
      getAllActive<BodyMeasurement>('bodyMeasurements'),
      getAllActive<ProgressPhoto>('progressPhotos'),
      getAllActive<CardioSession>('cardioSessions'),
    ])

    const activeWorkout =
      allSessions.find((s) => s.status === 'active') ?? null
    const completedSessions = allSessions
      .filter((s) => s.status === 'completed')
      .sort(
        (a, b) =>
          new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
      )

    const sortedGoals = [...nutritionGoals].sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )

    set({
      gymProfiles,
      exercises,
      routines,
      sessions: completedSessions,
      activeWorkout,
      foodItems,
      mealLogs,
      nutritionGoal: sortedGoals[0] ?? null,
      weightLogs: [...weightLogs].sort((a, b) => b.date.localeCompare(a.date)),
      bodyMeasurements: [...bodyMeasurements].sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
      progressPhotos: [...progressPhotos].sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
      cardioSessions: [...cardioSessions].sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
    })
  },

  setTheme: (theme) => {
    const next = { ...get().settings, theme }
    saveSettings(next)
    document.documentElement.classList.toggle('dark', theme === 'dark')
    set({ settings: next })
  },

  setUnit: (unit) => {
    const next = { ...get().settings, unit }
    saveSettings(next)
    set({ settings: next })
  },

  setLanguage: (language) => {
    const next = { ...get().settings, language }
    saveSettings(next)
    set({ settings: next })
  },

  setActiveGymId: (activeGymId) => {
    const next = { ...get().settings, activeGymId }
    saveSettings(next)
    set({ settings: next })
  },

  saveGymProfile: async (gym) => {
    const saved = await upsertEntity('gymProfiles', gym)
    set((state) => {
      const exists = state.gymProfiles.some((g) => g.id === saved.id)
      return {
        gymProfiles: exists
          ? state.gymProfiles.map((g) => (g.id === saved.id ? saved : g))
          : [...state.gymProfiles, saved],
      }
    })
  },

  deleteGymProfile: async (id) => {
    await softDeleteEntity<GymProfile>('gymProfiles', id)
    set((state) => {
      const remaining = state.gymProfiles.filter((g) => g.id !== id)
      const nextActive =
        state.settings.activeGymId === id
          ? remaining[0]?.id ?? null
          : state.settings.activeGymId
      const nextSettings = { ...state.settings, activeGymId: nextActive }
      saveSettings(nextSettings)
      return { gymProfiles: remaining, settings: nextSettings }
    })
  },

  saveExercise: async (exercise) => {
    const saved = await upsertEntity('exercises', exercise)
    set((state) => {
      const exists = state.exercises.some((e) => e.id === saved.id)
      return {
        exercises: exists
          ? state.exercises.map((e) => (e.id === saved.id ? saved : e))
          : [...state.exercises, saved],
      }
    })
  },

  deleteExercise: async (id) => {
    await softDeleteEntity<Exercise>('exercises', id)
    set((state) => ({
      exercises: state.exercises.filter((e) => e.id !== id),
    }))
  },

  saveRoutine: async (routine) => {
    const saved = await upsertEntity('routines', routine)
    set((state) => {
      const exists = state.routines.some((r) => r.id === saved.id)
      return {
        routines: exists
          ? state.routines.map((r) => (r.id === saved.id ? saved : r))
          : [...state.routines, saved],
      }
    })
  },

  duplicateRoutine: async (id) => {
    const source = get().routines.find((r) => r.id === id)
    if (!source) return
    const ts = nowISO()
    const copy: Routine = {
      ...source,
      id: createId(),
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: `${source.name} (Salinan)`,
      exercises: source.exercises.map((ex) => ({ ...ex, id: createId() })),
    }
    await get().saveRoutine(copy)
  },

  deleteRoutine: async (id) => {
    await softDeleteEntity<Routine>('routines', id)
    set((state) => ({
      routines: state.routines.filter((r) => r.id !== id),
    }))
  },

  startWorkout: async (routine) => {
    const { settings, sessions } = get()
    const ts = nowISO()

    const workoutExercises: WorkoutExercise[] = routine
      ? routine.exercises.map((re) => {
          const prevSets = getPreviousSetsForExercise(re.exerciseId, sessions)
          const sets: WorkoutSet[] = Array.from(
            { length: re.targetSets },
            (_, idx) => {
              const prev = prevSets[idx]
              return {
                id: createId(),
                setNumber: idx + 1,
                type: 'normal' as SetType,
                weight: prev ? prev.weight : 0,
                reps: prev ? prev.reps : re.targetRepsMin,
                rpe: null,
                completed: false,
              }
            }
          )
          return {
            id: createId(),
            exerciseId: re.exerciseId,
            sets,
            restSeconds: re.restSeconds || settings.defaultRestSeconds,
            notes: re.notes,
          }
        })
      : []

    const session: WorkoutSession = {
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: routine ? routine.name : 'Workout Bebas',
      routineId: routine ? routine.id : null,
      gymProfileId: settings.activeGymId,
      startedAt: ts,
      endedAt: null,
      status: 'active',
      exercises: workoutExercises,
      totalVolumeKg: 0,
    }

    const saved = await upsertEntity('workoutSessions', session)
    set({ activeWorkout: saved })
  },

  startPresetWorkout: async (preset) => {
    const { settings } = get()
    const ts = nowISO()

    const workoutExercises: WorkoutExercise[] = preset.exercises.map((pe) => ({
      id: createId(),
      exerciseId: pe.exerciseId,
      restSeconds: settings.defaultRestSeconds,
      notes: pe.isDuration ? 'Target dalam detik' : undefined,
      sets: Array.from({ length: pe.sets }, (_, idx) => ({
        id: createId(),
        setNumber: idx + 1,
        type: 'normal' as SetType,
        weight: pe.weightKg,
        reps: pe.reps,
        rpe: null,
        completed: false,
      })),
    }))

    const session: WorkoutSession = {
      id: createId(),
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: preset.title,
      routineId: null,
      gymProfileId: settings.activeGymId,
      startedAt: ts,
      endedAt: null,
      status: 'active',
      exercises: workoutExercises,
      totalVolumeKg: 0,
    }

    const saved = await upsertEntity('workoutSessions', session)
    set({ activeWorkout: saved })
  },

  updateActiveWorkoutMeta: async (patch) => {
    const current = get().activeWorkout
    if (!current) return
    const updated = await upsertEntity('workoutSessions', {
      ...current,
      ...patch,
    })
    set({ activeWorkout: updated })
  },

  addExerciseToWorkout: async (exerciseId) => {
    const current = get().activeWorkout
    if (!current) return
    const prevSets = getPreviousSetsForExercise(exerciseId, get().sessions)
    const firstPrev = prevSets[0]
    const newEx: WorkoutExercise = {
      id: createId(),
      exerciseId,
      restSeconds: get().settings.defaultRestSeconds,
      sets: [
        {
          id: createId(),
          setNumber: 1,
          type: 'normal',
          weight: firstPrev ? firstPrev.weight : 0,
          reps: firstPrev ? firstPrev.reps : 8,
          rpe: null,
          completed: false,
        },
      ],
    }
    const updated = await upsertEntity('workoutSessions', {
      ...current,
      exercises: [...current.exercises, newEx],
    })
    set({ activeWorkout: updated })
  },

  replaceExerciseInWorkout: async (workoutExerciseId, newExerciseId) => {
    const current = get().activeWorkout
    if (!current) return
    const updated = await upsertEntity('workoutSessions', {
      ...current,
      exercises: current.exercises.map((ex) =>
        ex.id === workoutExerciseId ? { ...ex, exerciseId: newExerciseId } : ex
      ),
    })
    set({ activeWorkout: updated })
  },

  removeExerciseFromWorkout: async (workoutExerciseId) => {
    const current = get().activeWorkout
    if (!current) return
    const nextExercises = current.exercises.filter(
      (ex) => ex.id !== workoutExerciseId
    )
    const nextSession: WorkoutSession = {
      ...current,
      exercises: nextExercises,
    }
    nextSession.totalVolumeKg = calculateSessionVolume(nextSession)
    const updated = await upsertEntity('workoutSessions', nextSession)
    set({ activeWorkout: updated })
  },

  addSetToExercise: async (workoutExerciseId) => {
    const current = get().activeWorkout
    if (!current) return
    const nextExercises = current.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex
      const lastSet = ex.sets[ex.sets.length - 1]
      const newSet: WorkoutSet = {
        id: createId(),
        setNumber: ex.sets.length + 1,
        type: 'normal',
        weight: lastSet ? lastSet.weight : 0,
        reps: lastSet ? lastSet.reps : 8,
        rpe: null,
        completed: false,
      }
      return { ...ex, sets: [...ex.sets, newSet] }
    })
    const updated = await upsertEntity('workoutSessions', {
      ...current,
      exercises: nextExercises,
    })
    set({ activeWorkout: updated })
  },

  prependWarmupSets: async (workoutExerciseId, workingWeightKg) => {
    const current = get().activeWorkout
    if (!current) return
    const warmups = generateWarmupSets(workingWeightKg)
    if (warmups.length === 0) return

    const nextExercises = current.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex
      const warmupWorkoutSets: WorkoutSet[] = warmups.map((w, idx) => ({
        id: createId(),
        setNumber: idx + 1,
        type: 'warmup',
        weight: w.weightKg,
        reps: w.reps,
        rpe: null,
        completed: false,
      }))
      const combined = [...warmupWorkoutSets, ...ex.sets].map((s, i) => ({
        ...s,
        setNumber: i + 1,
      }))
      return { ...ex, sets: combined }
    })

    const updated = await upsertEntity('workoutSessions', {
      ...current,
      exercises: nextExercises,
    })
    set({ activeWorkout: updated })
  },

  updateSet: async (workoutExerciseId, setId, patch) => {
    const current = get().activeWorkout
    if (!current) return { hitWeightPR: false, hit1RMPR: false }

    let hitWeightPR = false
    let hit1RMPR = false

    const nextExercises = current.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex
      const prs = getExercisePRs(
        ex.exerciseId,
        get().sessions,
        current.id,
        current.gymProfileId
      )

      const nextSets = ex.sets.map((s) => {
        if (s.id !== setId) return s
        const merged: WorkoutSet = { ...s, ...patch }
        if (merged.completed && merged.type !== 'warmup' && merged.weight > 0) {
          if (merged.weight > prs.maxWeightKg && prs.maxWeightKg > 0) {
            merged.isWeightPR = true
            hitWeightPR = true
          } else {
            merged.isWeightPR = false
          }
          const est = estimate1RM(merged.weight, merged.reps)
          if (est > prs.max1RMKg && prs.max1RMKg > 0) {
            merged.is1RMPR = true
            hit1RMPR = true
          } else {
            merged.is1RMPR = false
          }
        } else {
          merged.isWeightPR = false
          merged.is1RMPR = false
        }
        return merged
      })
      return { ...ex, sets: nextSets }
    })

    const nextSession: WorkoutSession = {
      ...current,
      exercises: nextExercises,
    }
    nextSession.totalVolumeKg = calculateSessionVolume(nextSession)

    const updated = await upsertEntity('workoutSessions', nextSession)
    set({ activeWorkout: updated })
    return { hitWeightPR, hit1RMPR }
  },

  removeSet: async (workoutExerciseId, setId) => {
    const current = get().activeWorkout
    if (!current) return
    const nextExercises = current.exercises.map((ex) => {
      if (ex.id !== workoutExerciseId) return ex
      const filtered = ex.sets
        .filter((s) => s.id !== setId)
        .map((s, i) => ({ ...s, setNumber: i + 1 }))
      return { ...ex, sets: filtered }
    })
    const nextSession: WorkoutSession = {
      ...current,
      exercises: nextExercises,
    }
    nextSession.totalVolumeKg = calculateSessionVolume(nextSession)
    const updated = await upsertEntity('workoutSessions', nextSession)
    set({ activeWorkout: updated })
  },

  finishWorkout: async () => {
    const current = get().activeWorkout
    if (!current) return
    const completed: WorkoutSession = {
      ...current,
      status: 'completed',
      endedAt: nowISO(),
      totalVolumeKg: calculateSessionVolume(current),
    }
    const saved = await upsertEntity('workoutSessions', completed)
    set((state) => ({
      activeWorkout: null,
      sessions: [saved, ...state.sessions],
    }))
    const user = get().user
    if (user && navigator.onLine) {
      set({ syncStatus: 'syncing' })
      try {
        await pushOutbox(user.id)
        set({ syncStatus: 'synced', lastSyncAt: getLastSyncAt() })
      } catch {
        set({ syncStatus: navigator.onLine ? 'synced' : 'offline' })
      }
    }
  },

  discardWorkout: async () => {
    const current = get().activeWorkout
    if (!current) return
    await softDeleteEntity<WorkoutSession>('workoutSessions', current.id)
    set({ activeWorkout: null })
  },

  updateCompletedSession: async (session) => {
    const updatedSession = {
      ...session,
      totalVolumeKg: calculateSessionVolume(session),
    }
    const saved = await upsertEntity('workoutSessions', updatedSession)
    set((state) => ({
      sessions: state.sessions.map((s) => (s.id === saved.id ? saved : s)),
    }))
  },

  deleteSession: async (id) => {
    await softDeleteEntity<WorkoutSession>('workoutSessions', id)
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== id),
    }))
  },

  addFoodItem: async (food) => {
    const saved = await upsertEntity('foodItems', food)
    set((state) => ({ foodItems: [saved, ...state.foodItems] }))
  },

  addMealLog: async (log) => {
    const saved = await upsertEntity('mealLogs', log)
    set((state) => ({ mealLogs: [saved, ...state.mealLogs] }))
  },

  deleteMealLog: async (id) => {
    await softDeleteEntity<MealLog>('mealLogs', id)
    set((state) => ({
      mealLogs: state.mealLogs.filter((m) => m.id !== id),
    }))
  },

  saveNutritionGoal: async (goal) => {
    const saved = await upsertEntity('nutritionGoals', goal)
    set({ nutritionGoal: saved })
  },

  addWeightLog: async (log) => {
    const saved = await upsertEntity('weightLogs', log)
    set((state) => ({
      weightLogs: [
        saved,
        ...state.weightLogs.filter((w) => w.id !== saved.id),
      ].sort((a, b) => b.date.localeCompare(a.date)),
    }))
  },

  deleteWeightLog: async (id) => {
    await softDeleteEntity<WeightLog>('weightLogs', id)
    set((state) => ({
      weightLogs: state.weightLogs.filter((w) => w.id !== id),
    }))
  },

  addBodyMeasurement: async (m) => {
    const saved = await upsertEntity('bodyMeasurements', m)
    set((state) => ({
      bodyMeasurements: [saved, ...state.bodyMeasurements].sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
    }))
  },

  deleteBodyMeasurement: async (id) => {
    await softDeleteEntity<BodyMeasurement>('bodyMeasurements', id)
    set((state) => ({
      bodyMeasurements: state.bodyMeasurements.filter((x) => x.id !== id),
    }))
  },

  addProgressPhoto: async (p) => {
    // Stored locally by default (enqueueSync = false) per privacy rules
    const saved = await upsertEntity('progressPhotos', p, false)
    set((state) => ({
      progressPhotos: [saved, ...state.progressPhotos].sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
    }))
  },

  deleteProgressPhoto: async (id) => {
    await softDeleteEntity<ProgressPhoto>('progressPhotos', id)
    set((state) => ({
      progressPhotos: state.progressPhotos.filter((x) => x.id !== id),
    }))
  },

  addCardioSession: async (c) => {
    const saved = await upsertEntity('cardioSessions', c)
    set((state) => ({
      cardioSessions: [saved, ...state.cardioSessions].sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
    }))
  },

  deleteCardioSession: async (id) => {
    await softDeleteEntity<CardioSession>('cardioSessions', id)
    set((state) => ({
      cardioSessions: state.cardioSessions.filter((x) => x.id !== id),
    }))
  },
}))
