import type { WeightUnit, WorkoutSession, WorkoutSet } from '../types'

const KG_TO_LB = 2.2046226218

export function formatWeight(weightKg: number, unit: WeightUnit): number {
  if (unit === 'kg') return Math.round(weightKg * 10) / 10
  return Math.round(weightKg * KG_TO_LB * 10) / 10
}

export function toKg(displayWeight: number, unit: WeightUnit): number {
  if (unit === 'kg') return Math.round(displayWeight * 100) / 100
  return Math.round((displayWeight / KG_TO_LB) * 100) / 100
}

/**
 * Epley formula for estimated 1RM.
 * Returns weight itself when reps === 1.
 */
export function estimate1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0
  if (reps === 1) return Math.round(weightKg * 10) / 10
  return Math.round(weightKg * (1 + reps / 30) * 10) / 10
}

export function calculateSetVolume(set: WorkoutSet): number {
  if (!set.completed || set.type === 'warmup') return 0
  return (set.weight || 0) * (set.reps || 0)
}

export function calculateSessionVolume(session: WorkoutSession): number {
  return session.exercises.reduce(
    (total, ex) =>
      total + ex.sets.reduce((exTotal, s) => exTotal + calculateSetVolume(s), 0),
    0
  )
}

export interface ExercisePRs {
  maxWeightKg: number
  max1RMKg: number
}

/**
 * Computes historical max weight and max estimated 1RM for an exercise
 * across completed sessions, optionally filtered by gymProfileId.
 */
export function getExercisePRs(
  exerciseId: string,
  sessions: WorkoutSession[],
  excludeSessionId?: string,
  gymProfileId?: string | null
): ExercisePRs {
  let maxWeightKg = 0
  let max1RMKg = 0

  for (const session of sessions) {
    if (session.deleted_at || session.status !== 'completed') continue
    if (excludeSessionId && session.id === excludeSessionId) continue
    if (gymProfileId && session.gymProfileId !== gymProfileId) continue

    for (const ex of session.exercises) {
      if (ex.exerciseId !== exerciseId) continue
      for (const s of ex.sets) {
        if (!s.completed || s.type === 'warmup') continue
        if (s.weight > maxWeightKg) maxWeightKg = s.weight
        const est = estimate1RM(s.weight, s.reps)
        if (est > max1RMKg) max1RMKg = est
      }
    }
  }

  return { maxWeightKg, max1RMKg }
}

/**
 * Finds the most recent completed sets for an exercise to autofill "Previous: 60kg x 8".
 */
export function getPreviousSetsForExercise(
  exerciseId: string,
  sessions: WorkoutSession[],
  excludeSessionId?: string
): WorkoutSet[] {
  const sorted = [...sessions]
    .filter(
      (s) =>
        !s.deleted_at &&
        s.status === 'completed' &&
        (!excludeSessionId || s.id !== excludeSessionId)
    )
    .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime())

  for (const session of sorted) {
    const found = session.exercises.find((e) => e.exerciseId === exerciseId)
    if (found && found.sets.length > 0) {
      return found.sets
    }
  }
  return []
}

/**
 * Rule-based next weight suggestion:
 * If all working sets in the previous session hit >= 8 reps (or >= targetRepsMax)
 * with RPE <= 8 (or no RPE), suggest +2.5 kg.
 */
export function suggestNextWeightKg(
  previousSets: WorkoutSet[],
  targetRepsMax = 10
): number | null {
  const working = previousSets.filter((s) => s.completed && s.type !== 'warmup')
  if (working.length === 0) return null

  const lastWeight = working[working.length - 1].weight
  if (lastWeight <= 0) return null

  const allHitTarget = working.every(
    (s) => s.reps >= targetRepsMax && (s.rpe == null || s.rpe <= 8.5)
  )
  if (allHitTarget) {
    return Math.round((lastWeight + 2.5) * 10) / 10
  }
  return lastWeight
}

export function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
