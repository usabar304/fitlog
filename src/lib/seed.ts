import type { EquipmentType, Exercise, GymProfile, MuscleGroup, Routine } from '../types'
import { getDB, nowISO } from './db'

interface SeedExerciseDef {
  id: string
  name: string
  muscleGroup: MuscleGroup
  secondaryMuscles: MuscleGroup[]
  equipment: EquipmentType[]
  substitutes?: string[]
}

const SEED_EXERCISES: SeedExerciseDef[] = [
  // Chest (6)
  { id: 'ex-bench-press', name: 'Barbell Bench Press', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: ['barbell', 'bench', 'rack'], substitutes: ['ex-db-bench-press', 'ex-push-up', 'ex-chest-press-machine'] },
  { id: 'ex-incline-db-press', name: 'Incline Dumbbell Press', muscleGroup: 'chest', secondaryMuscles: ['shoulders', 'triceps'], equipment: ['dumbbell', 'bench'], substitutes: ['ex-incline-bb-press', 'ex-push-up'] },
  { id: 'ex-db-bench-press', name: 'Dumbbell Bench Press', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: ['dumbbell', 'bench'], substitutes: ['ex-bench-press', 'ex-push-up'] },
  { id: 'ex-cable-fly', name: 'Cable Chest Fly', muscleGroup: 'chest', secondaryMuscles: ['shoulders'], equipment: ['cable'], substitutes: ['ex-db-fly', 'ex-push-up'] },
  { id: 'ex-db-fly', name: 'Dumbbell Chest Fly', muscleGroup: 'chest', secondaryMuscles: ['shoulders'], equipment: ['dumbbell', 'bench'], substitutes: ['ex-cable-fly'] },
  { id: 'ex-push-up', name: 'Push-Up', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders', 'core'], equipment: ['bodyweight'], substitutes: ['ex-db-bench-press'] },
  { id: 'ex-chest-press-machine', name: 'Chest Press Machine', muscleGroup: 'chest', secondaryMuscles: ['triceps', 'shoulders'], equipment: ['machine'], substitutes: ['ex-db-bench-press', 'ex-bench-press'] },
  { id: 'ex-incline-bb-press', name: 'Incline Barbell Press', muscleGroup: 'chest', secondaryMuscles: ['shoulders', 'triceps'], equipment: ['barbell', 'bench', 'rack'], substitutes: ['ex-incline-db-press'] },
  { id: 'ex-db-floor-press', name: 'DB Chest Press Lantai', muscleGroup: 'chest', secondaryMuscles: ['triceps'], equipment: ['dumbbell'], substitutes: ['ex-db-bench-press', 'ex-push-up'] },

  // Back (7)
  { id: 'ex-deadlift', name: 'Conventional Deadlift', muscleGroup: 'back', secondaryMuscles: ['hamstrings', 'glutes', 'core'], equipment: ['barbell'], substitutes: ['ex-rdl', 'ex-db-rdl'] },
  { id: 'ex-pull-up', name: 'Pull-Up', muscleGroup: 'back', secondaryMuscles: ['biceps'], equipment: ['pullup_bar', 'bodyweight'], substitutes: ['ex-lat-pulldown', 'ex-db-row'] },
  { id: 'ex-lat-pulldown', name: 'Lat Pulldown', muscleGroup: 'back', secondaryMuscles: ['biceps'], equipment: ['cable'], substitutes: ['ex-pull-up', 'ex-db-row'] },
  { id: 'ex-bb-row', name: 'Barbell Bent-Over Row', muscleGroup: 'back', secondaryMuscles: ['biceps', 'core'], equipment: ['barbell'], substitutes: ['ex-db-row', 'ex-seated-cable-row'] },
  { id: 'ex-db-row', name: 'One-Arm Dumbbell Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], equipment: ['dumbbell', 'bench'], substitutes: ['ex-bb-row', 'ex-seated-cable-row'] },
  { id: 'ex-seated-cable-row', name: 'Seated Cable Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], equipment: ['cable'], substitutes: ['ex-db-row', 'ex-bb-row'] },
  { id: 'ex-face-pull', name: 'Face Pull', muscleGroup: 'back', secondaryMuscles: ['shoulders'], equipment: ['cable'], substitutes: ['ex-db-rear-delt-fly'] },
  { id: 'ex-db-bent-over-row', name: 'Dumbbell Bent Over Row', muscleGroup: 'back', secondaryMuscles: ['biceps'], equipment: ['dumbbell'], substitutes: ['ex-bb-row', 'ex-db-row'] },
  { id: 'ex-superman', name: 'Superman', muscleGroup: 'back', secondaryMuscles: [], equipment: ['bodyweight'], substitutes: ['ex-db-rdl'] },
  { id: 'ex-renegade-row', name: 'Renegade Row', muscleGroup: 'back', secondaryMuscles: ['core'], equipment: ['dumbbell'], substitutes: ['ex-db-row', 'ex-plank'] },

  // Shoulders (6)
  { id: 'ex-ohp', name: 'Barbell Overhead Press', muscleGroup: 'shoulders', secondaryMuscles: ['triceps', 'core'], equipment: ['barbell', 'rack'], substitutes: ['ex-db-shoulder-press'] },
  { id: 'ex-db-shoulder-press', name: 'Dumbbell Shoulder Press', muscleGroup: 'shoulders', secondaryMuscles: ['triceps'], equipment: ['dumbbell'], substitutes: ['ex-ohp', 'ex-pike-push-up'] },
  { id: 'ex-lateral-raise', name: 'Dumbbell Lateral Raise', muscleGroup: 'shoulders', secondaryMuscles: [], equipment: ['dumbbell'], substitutes: ['ex-cable-lateral-raise'] },
  { id: 'ex-cable-lateral-raise', name: 'Cable Lateral Raise', muscleGroup: 'shoulders', secondaryMuscles: [], equipment: ['cable'], substitutes: ['ex-lateral-raise'] },
  { id: 'ex-db-rear-delt-fly', name: 'Dumbbell Rear Delt Fly', muscleGroup: 'shoulders', secondaryMuscles: ['back'], equipment: ['dumbbell'], substitutes: ['ex-face-pull'] },
  { id: 'ex-pike-push-up', name: 'Pike Push-Up', muscleGroup: 'shoulders', secondaryMuscles: ['triceps'], equipment: ['bodyweight'], substitutes: ['ex-db-shoulder-press'] },
  { id: 'ex-db-front-raise', name: 'Dumbbell Front Raise', muscleGroup: 'shoulders', secondaryMuscles: [], equipment: ['dumbbell'], substitutes: ['ex-lateral-raise'] },
  { id: 'ex-db-shrug', name: 'Dumbbell Shrug', muscleGroup: 'shoulders', secondaryMuscles: ['back'], equipment: ['dumbbell'], substitutes: [] },

  // Biceps (4)
  { id: 'ex-bb-curl', name: 'Barbell Bicep Curl', muscleGroup: 'biceps', secondaryMuscles: [], equipment: ['barbell'], substitutes: ['ex-db-curl', 'ex-ez-curl'] },
  { id: 'ex-db-curl', name: 'Dumbbell Bicep Curl', muscleGroup: 'biceps', secondaryMuscles: [], equipment: ['dumbbell'], substitutes: ['ex-cable-curl', 'ex-hammer-curl'] },
  { id: 'ex-hammer-curl', name: 'Dumbbell Hammer Curl', muscleGroup: 'biceps', secondaryMuscles: [], equipment: ['dumbbell'], substitutes: ['ex-db-curl'] },
  { id: 'ex-cable-curl', name: 'Cable Bicep Curl', muscleGroup: 'biceps', secondaryMuscles: [], equipment: ['cable'], substitutes: ['ex-db-curl'] },
  { id: 'ex-ez-curl', name: 'EZ-Bar Curl', muscleGroup: 'biceps', secondaryMuscles: [], equipment: ['ez_bar'], substitutes: ['ex-db-curl', 'ex-bb-curl'] },

  // Triceps (4)
  { id: 'ex-tricep-pushdown', name: 'Cable Tricep Pushdown', muscleGroup: 'triceps', secondaryMuscles: [], equipment: ['cable'], substitutes: ['ex-db-overhead-ext', 'ex-close-grip-pushup'] },
  { id: 'ex-db-overhead-ext', name: 'Dumbbell Overhead Tricep Extension', muscleGroup: 'triceps', secondaryMuscles: [], equipment: ['dumbbell'], substitutes: ['ex-tricep-pushdown'] },
  { id: 'ex-skull-crusher', name: 'EZ-Bar Skull Crusher', muscleGroup: 'triceps', secondaryMuscles: [], equipment: ['ez_bar', 'bench'], substitutes: ['ex-db-overhead-ext'] },
  { id: 'ex-close-grip-pushup', name: 'Close-Grip Push-Up', muscleGroup: 'triceps', secondaryMuscles: ['chest'], equipment: ['bodyweight'], substitutes: ['ex-tricep-pushdown'] },
  { id: 'ex-db-tricep-kickback', name: 'Dumbbell Tricep Kickback', muscleGroup: 'triceps', secondaryMuscles: [], equipment: ['dumbbell'], substitutes: ['ex-db-overhead-ext'] },

  // Quads (5)
  { id: 'ex-squat', name: 'Barbell Back Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes', 'core'], equipment: ['barbell', 'rack'], substitutes: ['ex-goblet-squat', 'ex-leg-press'] },
  { id: 'ex-goblet-squat', name: 'Dumbbell Goblet Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes', 'core'], equipment: ['dumbbell'], substitutes: ['ex-squat', 'ex-bw-squat'] },
  { id: 'ex-leg-press', name: 'Leg Press', muscleGroup: 'quads', secondaryMuscles: ['glutes'], equipment: ['machine'], substitutes: ['ex-squat', 'ex-goblet-squat'] },
  { id: 'ex-leg-extension', name: 'Leg Extension', muscleGroup: 'quads', secondaryMuscles: [], equipment: ['machine'], substitutes: ['ex-bulgarian-split-squat'] },
  { id: 'ex-bulgarian-split-squat', name: 'Bulgarian Split Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes'], equipment: ['dumbbell', 'bench'], substitutes: ['ex-lunges'] },
  { id: 'ex-bw-squat', name: 'Bodyweight Squat', muscleGroup: 'quads', secondaryMuscles: ['glutes'], equipment: ['bodyweight'], substitutes: ['ex-goblet-squat'] },

  // Hamstrings & Glutes (5)
  { id: 'ex-rdl', name: 'Barbell Romanian Deadlift', muscleGroup: 'hamstrings', secondaryMuscles: ['glutes', 'back'], equipment: ['barbell'], substitutes: ['ex-db-rdl', 'ex-leg-curl'] },
  { id: 'ex-db-rdl', name: 'Dumbbell Romanian Deadlift', muscleGroup: 'hamstrings', secondaryMuscles: ['glutes', 'back'], equipment: ['dumbbell'], substitutes: ['ex-rdl', 'ex-leg-curl'] },
  { id: 'ex-db-deadlift', name: 'DB Deadlift', muscleGroup: 'hamstrings', secondaryMuscles: ['glutes', 'quads', 'back'], equipment: ['dumbbell'], substitutes: ['ex-db-rdl', 'ex-deadlift'] },
  { id: 'ex-leg-curl', name: 'Lying Leg Curl', muscleGroup: 'hamstrings', secondaryMuscles: [], equipment: ['machine'], substitutes: ['ex-db-rdl'] },
  { id: 'ex-hip-thrust', name: 'Barbell Hip Thrust', muscleGroup: 'glutes', secondaryMuscles: ['hamstrings'], equipment: ['barbell', 'bench'], substitutes: ['ex-glute-bridge'] },
  { id: 'ex-glute-bridge', name: 'Bodyweight Glute Bridge', muscleGroup: 'glutes', secondaryMuscles: ['hamstrings'], equipment: ['bodyweight'], substitutes: ['ex-hip-thrust'] },
  { id: 'ex-lunges', name: 'Dumbbell Walking Lunges', muscleGroup: 'glutes', secondaryMuscles: ['quads', 'hamstrings'], equipment: ['dumbbell'], substitutes: ['ex-bulgarian-split-squat'] },

  // Calves & Core (4)
  { id: 'ex-calf-raise', name: 'Standing Calf Raise', muscleGroup: 'calves', secondaryMuscles: [], equipment: ['bodyweight'], substitutes: ['ex-db-calf-raise'] },
  { id: 'ex-db-calf-raise', name: 'Dumbbell Calf Raise', muscleGroup: 'calves', secondaryMuscles: [], equipment: ['dumbbell'], substitutes: ['ex-calf-raise'] },
  { id: 'ex-plank', name: 'Plank', muscleGroup: 'core', secondaryMuscles: [], equipment: ['bodyweight'], substitutes: ['ex-crunch'] },
  { id: 'ex-crunch', name: 'Cable / Bodyweight Crunch', muscleGroup: 'core', secondaryMuscles: [], equipment: ['bodyweight'], substitutes: ['ex-plank'] },
  { id: 'ex-russian-twist', name: 'Russian Twist', muscleGroup: 'core', secondaryMuscles: [], equipment: ['bodyweight', 'dumbbell'], substitutes: ['ex-plank', 'ex-crunch'] },

  // Full Body (2)
  { id: 'ex-burpees', name: 'Burpees', muscleGroup: 'full_body', secondaryMuscles: [], equipment: ['bodyweight'], substitutes: ['ex-db-thruster'] },
  { id: 'ex-db-thruster', name: 'DB Thruster', muscleGroup: 'full_body', secondaryMuscles: [], equipment: ['dumbbell'], substitutes: ['ex-burpees', 'ex-goblet-squat'] },
]

export async function seedInitialData(): Promise<void> {
  const db = await getDB()
  const ts = nowISO()

  // Ensure any newly added seed exercises exist even for returning users
  const existingExerciseIds = new Set(await db.getAllKeys('exercises'))
  if (existingExerciseIds.size > 0) {
    const missing = SEED_EXERCISES.filter((def) => !existingExerciseIds.has(def.id))
    if (missing.length > 0) {
      const exTx = db.transaction('exercises', 'readwrite')
      for (const def of missing) {
        const ex: Exercise = {
          id: def.id,
          user_id: null,
          created_at: ts,
          updated_at: ts,
          deleted_at: null,
          name: def.name,
          muscleGroup: def.muscleGroup,
          secondaryMuscles: def.secondaryMuscles,
          equipment: def.equipment,
          isCustom: false,
          substitutes: def.substitutes ?? [],
        }
        await exTx.store.put(ex)
      }
      await exTx.done
    }
    return
  }

  // 1. Seed Gym Profiles
  const homeGym: GymProfile = {
    id: 'gym-home-default',
    user_id: null,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
    name: 'Home Gym',
    type: 'home',
    equipment: ['dumbbell', 'bench', 'bodyweight', 'pullup_bar', 'bands'],
    customDumbbells: [2.5, 5, 7.5, 10, 12.5, 15, 20, 25],
    customPlates: [1.25, 2.5, 5, 10, 20],
  }

  const commercialGym: GymProfile = {
    id: 'gym-commercial-default',
    user_id: null,
    created_at: ts,
    updated_at: ts,
    deleted_at: null,
    name: 'Gym Komersial',
    type: 'commercial',
    equipment: [
      'barbell',
      'dumbbell',
      'cable',
      'machine',
      'bodyweight',
      'kettlebell',
      'pullup_bar',
      'bench',
      'rack',
      'ez_bar',
      'smith_machine',
    ],
    customDumbbells: [],
    customPlates: [1.25, 2.5, 5, 10, 15, 20, 25],
  }

  const tx = db.transaction(
    ['gymProfiles', 'exercises', 'routines'],
    'readwrite'
  )

  await tx.objectStore('gymProfiles').put(homeGym)
  await tx.objectStore('gymProfiles').put(commercialGym)

  // 2. Seed ~42 Exercises
  for (const def of SEED_EXERCISES) {
    const ex: Exercise = {
      id: def.id,
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: def.name,
      muscleGroup: def.muscleGroup,
      secondaryMuscles: def.secondaryMuscles,
      equipment: def.equipment,
      isCustom: false,
      substitutes: def.substitutes ?? [],
    }
    await tx.objectStore('exercises').put(ex)
  }

  // 3. Seed 3 Ready-to-Use Routines
  const routines: Routine[] = [
    {
      id: 'routine-ppl-push',
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: 'Push / Pull / Legs (Push Day)',
      description: 'Fokus dada, bahu, dan trisep dengan gerakan compound & isolasi.',
      exercises: [
        { id: 're-1', exerciseId: 'ex-bench-press', targetSets: 4, targetRepsMin: 6, targetRepsMax: 8, restSeconds: 120 },
        { id: 're-2', exerciseId: 'ex-incline-db-press', targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, restSeconds: 90 },
        { id: 're-3', exerciseId: 'ex-db-shoulder-press', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 90 },
        { id: 're-4', exerciseId: 'ex-lateral-raise', targetSets: 3, targetRepsMin: 12, targetRepsMax: 15, restSeconds: 60 },
        { id: 're-5', exerciseId: 'ex-tricep-pushdown', targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 60 },
      ],
    },
    {
      id: 'routine-full-body-3x',
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: 'Full Body 3x',
      description: 'Program 3x seminggu melatih seluruh tubuh secara seimbang.',
      exercises: [
        { id: 're-fb-1', exerciseId: 'ex-squat', targetSets: 3, targetRepsMin: 6, targetRepsMax: 8, restSeconds: 120 },
        { id: 're-fb-2', exerciseId: 'ex-bench-press', targetSets: 3, targetRepsMin: 6, targetRepsMax: 8, restSeconds: 90 },
        { id: 're-fb-3', exerciseId: 'ex-bb-row', targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, restSeconds: 90 },
        { id: 're-fb-4', exerciseId: 'ex-ohp', targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, restSeconds: 90 },
        { id: 're-fb-5', exerciseId: 'ex-rdl', targetSets: 3, targetRepsMin: 8, targetRepsMax: 10, restSeconds: 90 },
      ],
    },
    {
      id: 'routine-beginner-db',
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      name: 'Beginner Dumbbell Only',
      description: 'Program pemula khusus dumbbell & bodyweight, cocok untuk Home Gym.',
      exercises: [
        { id: 're-db-1', exerciseId: 'ex-goblet-squat', targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 90 },
        { id: 're-db-2', exerciseId: 'ex-db-bench-press', targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, restSeconds: 90 },
        { id: 're-db-3', exerciseId: 'ex-db-row', targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 90 },
        { id: 're-db-4', exerciseId: 'ex-db-shoulder-press', targetSets: 3, targetRepsMin: 10, targetRepsMax: 12, restSeconds: 90 },
        { id: 're-db-5', exerciseId: 'ex-db-curl', targetSets: 2, targetRepsMin: 10, targetRepsMax: 15, restSeconds: 60 },
        { id: 're-db-6', exerciseId: 'ex-plank', targetSets: 3, targetRepsMin: 30, targetRepsMax: 60, restSeconds: 60 },
      ],
    },
  ]

  for (const r of routines) {
    await tx.objectStore('routines').put(r)
  }

  await tx.done
}
