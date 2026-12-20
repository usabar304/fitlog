export interface CuttingPresetExercise {
  exerciseId: string
  label: string
  sets: number
  reps: number
  weightKg: number
  isDuration?: boolean
}

export interface CuttingPresetDay {
  id: string
  day: string
  title: string
  subtitle: string
  exercises: CuttingPresetExercise[]
}

export const CUTTING_PRESET_5_DAYS: CuttingPresetDay[] = [
  {
    id: 'cutting-mon',
    day: 'Senin',
    title: 'Senin — Dada & Trisep',
    subtitle: '5 latihan · Push & Triceps',
    exercises: [
      { exerciseId: 'ex-push-up', label: 'Push-up', sets: 4, reps: 15, weightKg: 0 },
      { exerciseId: 'ex-db-floor-press', label: 'DB Chest Press lantai', sets: 4, reps: 12, weightKg: 10 },
      { exerciseId: 'ex-db-fly', label: 'Chest Fly', sets: 3, reps: 12, weightKg: 5 },
      { exerciseId: 'ex-db-overhead-ext', label: 'Overhead Tricep Ext', sets: 3, reps: 12, weightKg: 5 },
      { exerciseId: 'ex-db-tricep-kickback', label: 'Kickback', sets: 3, reps: 15, weightKg: 5 },
    ],
  },
  {
    id: 'cutting-tue',
    day: 'Selasa',
    title: 'Selasa — Punggung & Bisep',
    subtitle: '5 latihan · Pull & Biceps',
    exercises: [
      { exerciseId: 'ex-db-row', label: 'DB Row', sets: 4, reps: 12, weightKg: 10 },
      { exerciseId: 'ex-db-bent-over-row', label: 'Bent Over Row', sets: 4, reps: 12, weightKg: 10 },
      { exerciseId: 'ex-superman', label: 'Superman', sets: 3, reps: 15, weightKg: 0 },
      { exerciseId: 'ex-db-curl', label: 'Bicep Curl', sets: 4, reps: 12, weightKg: 10 },
      { exerciseId: 'ex-hammer-curl', label: 'Hammer Curl', sets: 3, reps: 12, weightKg: 5 },
    ],
  },
  {
    id: 'cutting-wed',
    day: 'Rabu',
    title: 'Rabu — Kaki & Core',
    subtitle: '5 latihan · Legs & Core',
    exercises: [
      { exerciseId: 'ex-goblet-squat', label: 'Goblet Squat', sets: 4, reps: 15, weightKg: 10 },
      { exerciseId: 'ex-lunges', label: 'Lunges', sets: 4, reps: 12, weightKg: 5 },
      { exerciseId: 'ex-db-rdl', label: 'Romanian Deadlift', sets: 4, reps: 12, weightKg: 10 },
      { exerciseId: 'ex-calf-raise', label: 'Calf Raise', sets: 3, reps: 20, weightKg: 0 },
      { exerciseId: 'ex-plank', label: 'Plank', sets: 3, reps: 45, weightKg: 0, isDuration: true },
    ],
  },
  {
    id: 'cutting-fri',
    day: 'Jumat',
    title: 'Jumat — Bahu & HIIT',
    subtitle: '5 latihan · Shoulders & Conditioning',
    exercises: [
      { exerciseId: 'ex-db-shoulder-press', label: 'Shoulder Press', sets: 4, reps: 12, weightKg: 10 },
      { exerciseId: 'ex-lateral-raise', label: 'Lateral Raise', sets: 4, reps: 15, weightKg: 5 },
      { exerciseId: 'ex-db-front-raise', label: 'Front Raise', sets: 3, reps: 12, weightKg: 5 },
      { exerciseId: 'ex-db-shrug', label: 'Shrug', sets: 3, reps: 15, weightKg: 10 },
      { exerciseId: 'ex-burpees', label: 'Burpees', sets: 4, reps: 10, weightKg: 0 },
    ],
  },
  {
    id: 'cutting-sat',
    day: 'Sabtu',
    title: 'Sabtu — Full Body',
    subtitle: '4 latihan · Full Body Conditioning',
    exercises: [
      { exerciseId: 'ex-db-thruster', label: 'DB Thruster', sets: 4, reps: 10, weightKg: 5 },
      { exerciseId: 'ex-renegade-row', label: 'Renegade Row', sets: 3, reps: 8, weightKg: 5 },
      { exerciseId: 'ex-db-deadlift', label: 'DB Deadlift', sets: 4, reps: 12, weightKg: 10 },
      { exerciseId: 'ex-russian-twist', label: 'Russian Twist', sets: 3, reps: 20, weightKg: 5 },
    ],
  },
]
