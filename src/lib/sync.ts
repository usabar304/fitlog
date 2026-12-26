import { createId, getDB, nowISO } from './db'
import { supabase } from './supabase'
import { calculateSessionVolume } from './math'
import type {
  BaseEntity,
  Exercise,
  GymProfile,
  Routine,
  SyncEntityName,
  SyncOutboxItem,
  WorkoutSession,
} from '../types'

const LAST_SYNC_KEY = 'fitlog-last-sync-at'

export function getLastSyncAt(): string | null {
  try {
    return localStorage.getItem(LAST_SYNC_KEY)
  } catch {
    return null
  }
}

export function setLastSyncAt(iso: string) {
  try {
    localStorage.setItem(LAST_SYNC_KEY, iso)
  } catch {
    // ignore
  }
}

const TABLE_MAP: Record<SyncEntityName, string> = {
  gymProfiles: 'gym_profiles',
  exercises: 'exercises',
  routines: 'routines',
  workoutSessions: 'workout_sessions',
  foodItems: 'food_items',
  mealLogs: 'meal_logs',
  nutritionGoals: 'nutrition_goals',
  weightLogs: 'weight_logs',
  bodyMeasurements: 'body_measurements',
  progressPhotos: 'progress_photos',
  cardioSessions: 'cardio_sessions',
}

function toRemoteRow(
  entity: SyncEntityName,
  payload: unknown,
  userId: string
): Record<string, unknown> {
  if (entity === 'gymProfiles') {
    const g = payload as GymProfile
    return {
      id: g.id,
      user_id: userId,
      name: g.name,
      type: g.type,
      equipment: g.equipment,
      plates: g.customPlates,
      dumbbells: g.customDumbbells,
      created_at: g.created_at,
      updated_at: g.updated_at,
      deleted_at: g.deleted_at,
    }
  }
  if (entity === 'exercises') {
    const e = payload as Exercise
    return {
      id: e.id,
      user_id: userId,
      name: e.name,
      muscle_group: e.muscleGroup,
      equipment: e.equipment,
      is_custom: e.isCustom,
      notes: e.notes ?? null,
      created_at: e.created_at,
      updated_at: e.updated_at,
      deleted_at: e.deleted_at,
    }
  }
  if (entity === 'routines') {
    const r = payload as Routine
    return {
      id: r.id,
      user_id: userId,
      name: r.name,
      description: r.description ?? null,
      gym_profile_id: null,
      exercises: r.exercises,
      created_at: r.created_at,
      updated_at: r.updated_at,
      deleted_at: r.deleted_at,
    }
  }
  const s = payload as WorkoutSession
  const durationSec =
    s.endedAt && s.startedAt
      ? Math.max(
          0,
          Math.floor(
            (new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) /
              1000
          )
        )
      : null
  return {
    id: s.id,
    user_id: userId,
    routine_id: s.routineId,
    gym_profile_id: s.gymProfileId,
    name: s.name,
    started_at: s.startedAt,
    finished_at: s.endedAt,
    duration_seconds: durationSec,
    sets: s.exercises,
    notes: s.notes ?? null,
    created_at: s.created_at,
    updated_at: s.updated_at,
    deleted_at: s.deleted_at,
  }
}

function fromRemoteRow(
  entity: SyncEntityName,
  row: Record<string, unknown>
): BaseEntity {
  if (entity === 'gymProfiles') {
    const g: GymProfile = {
      id: String(row.id),
      user_id: row.user_id ? String(row.user_id) : null,
      name: String(row.name ?? ''),
      type: (row.type as GymProfile['type']) ?? 'commercial',
      equipment: Array.isArray(row.equipment) ? row.equipment : [],
      customPlates: Array.isArray(row.plates) ? row.plates : [],
      customDumbbells: Array.isArray(row.dumbbells) ? row.dumbbells : [],
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      deleted_at: row.deleted_at ? String(row.deleted_at) : null,
    }
    return g
  }
  if (entity === 'exercises') {
    const e: Exercise = {
      id: String(row.id),
      user_id: row.user_id ? String(row.user_id) : null,
      name: String(row.name ?? ''),
      muscleGroup: (row.muscle_group as Exercise['muscleGroup']) ?? 'chest',
      secondaryMuscles: [],
      equipment: Array.isArray(row.equipment) ? row.equipment : [],
      isCustom: Boolean(row.is_custom),
      notes: row.notes ? String(row.notes) : undefined,
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      deleted_at: row.deleted_at ? String(row.deleted_at) : null,
    }
    return e
  }
  if (entity === 'routines') {
    const r: Routine = {
      id: String(row.id),
      user_id: row.user_id ? String(row.user_id) : null,
      name: String(row.name ?? ''),
      description: row.description ? String(row.description) : undefined,
      exercises: Array.isArray(row.exercises) ? row.exercises : [],
      created_at: String(row.created_at),
      updated_at: String(row.updated_at),
      deleted_at: row.deleted_at ? String(row.deleted_at) : null,
    }
    return r
  }
  const s: WorkoutSession = {
    id: String(row.id),
    user_id: row.user_id ? String(row.user_id) : null,
    routineId: row.routine_id ? String(row.routine_id) : null,
    gymProfileId: row.gym_profile_id ? String(row.gym_profile_id) : null,
    name: String(row.name ?? 'Workout'),
    startedAt: String(row.started_at),
    endedAt: row.finished_at ? String(row.finished_at) : null,
    status: row.finished_at ? 'completed' : 'active',
    exercises: Array.isArray(row.sets) ? row.sets : [],
    notes: row.notes ? String(row.notes) : undefined,
    totalVolumeKg: 0,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    deleted_at: row.deleted_at ? String(row.deleted_at) : null,
  }
  s.totalVolumeKg = calculateSessionVolume(s)
  return s
}

export async function pushOutbox(userId: string): Promise<void> {
  if (!supabase || !navigator.onLine) return
  const db = await getDB()
  const items = (await db.getAll('syncOutbox')) as SyncOutboxItem[]
  if (items.length === 0) return

  items.sort(
    (a, b) =>
      new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
  )

  const REMOTE_SYNC_ENTITIES = new Set<SyncEntityName>([
    'gymProfiles',
    'exercises',
    'routines',
    'workoutSessions',
  ])

  for (const item of items) {
    if (!REMOTE_SYNC_ENTITIES.has(item.entity)) {
      continue
    }
    const table = TABLE_MAP[item.entity]
    const row = toRemoteRow(item.entity, item.payload, userId)
    const { error } = await supabase
      .from(table)
      .upsert(row, { onConflict: 'id' })
    if (error) {
      throw error
    }
    await db.delete('syncOutbox', item.id)
  }
}

export async function pullDelta(
  userId: string,
  sinceIso: string | null
): Promise<void> {
  if (!supabase || !navigator.onLine) return
  const db = await getDB()
  const entities: SyncEntityName[] = [
    'gymProfiles',
    'exercises',
    'routines',
    'workoutSessions',
  ]

  for (const entity of entities) {
    const table = TABLE_MAP[entity]
    let query = supabase.from(table).select('*').eq('user_id', userId)
    if (sinceIso) {
      query = query.gt('updated_at', sinceIso)
    }
    const { data, error } = await query
    if (error) throw error
    if (!data || data.length === 0) continue

    const tx = db.transaction(entity, 'readwrite')
    const store = tx.objectStore(entity)
    for (const raw of data) {
      const remote = fromRemoteRow(entity, raw as Record<string, unknown>)
      const local = (await store.get(remote.id)) as BaseEntity | undefined
      // Last-write-wins based on updated_at
      if (
        !local ||
        new Date(remote.updated_at).getTime() >
          new Date(local.updated_at).getTime()
      ) {
        await store.put(remote as never)
      }
    }
    await tx.done
  }

  setLastSyncAt(nowISO())
}

export async function syncWithCloud(userId: string): Promise<void> {
  await pushOutbox(userId)
  await pullDelta(userId, getLastSyncAt())
}

export async function migrateLocalDataToUser(userId: string): Promise<void> {
  const db = await getDB()
  const entities: SyncEntityName[] = [
    'gymProfiles',
    'exercises',
    'routines',
    'workoutSessions',
  ]

  for (const entity of entities) {
    const all = (await db.getAll(entity)) as unknown as BaseEntity[]
    const unowned = all.filter((item) => item.user_id === null)
    if (unowned.length === 0) continue

    const tx = db.transaction([entity, 'syncOutbox'], 'readwrite')
    for (const item of unowned) {
      const updated = { ...item, user_id: userId, updated_at: nowISO() }
      await tx.objectStore(entity).put(updated as never)
      const outbox: SyncOutboxItem = {
        id: createId(),
        entity,
        entity_id: updated.id,
        action: updated.deleted_at ? 'delete' : 'upsert',
        payload: updated,
        created_at: nowISO(),
      }
      await tx.objectStore('syncOutbox').put(outbox)
    }
    await tx.done
  }

  await pushOutbox(userId)
  await pullDelta(userId, null)
}

export async function deleteAllCloudData(userId: string): Promise<void> {
  if (!supabase) return
  const tables = [
    'workout_sessions',
    'routines',
    'exercises',
    'gym_profiles',
  ]
  for (const table of tables) {
    const { error } = await supabase.from(table).delete().eq('user_id', userId)
    if (error) throw error
  }
}
