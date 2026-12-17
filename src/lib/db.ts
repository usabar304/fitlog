import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type {
  BaseEntity,
  BodyMeasurement,
  CardioSession,
  Exercise,
  FoodItem,
  GymProfile,
  MealLog,
  NutritionGoal,
  ProgressPhoto,
  Routine,
  SyncEntityName,
  SyncOutboxItem,
  WeightLog,
  WorkoutSession,
} from '../types'

const DB_NAME = 'fitlog-db'
const DB_VERSION = 3

interface FitLogDB extends DBSchema {
  gymProfiles: {
    key: string
    value: GymProfile
    indexes: { 'by-updated': string }
  }
  exercises: {
    key: string
    value: Exercise
    indexes: { 'by-updated': string; 'by-muscle': string }
  }
  routines: {
    key: string
    value: Routine
    indexes: { 'by-updated': string }
  }
  workoutSessions: {
    key: string
    value: WorkoutSession
    indexes: { 'by-updated': string; 'by-status': string; 'by-started': string }
  }
  syncOutbox: {
    key: string
    value: SyncOutboxItem
    indexes: { 'by-created': string }
  }
  foodItems: {
    key: string
    value: FoodItem
    indexes: { 'by-updated': string }
  }
  mealLogs: {
    key: string
    value: MealLog
    indexes: { 'by-updated': string; 'by-date': string }
  }
  nutritionGoals: {
    key: string
    value: NutritionGoal
    indexes: { 'by-updated': string }
  }
  weightLogs: {
    key: string
    value: WeightLog
    indexes: { 'by-updated': string; 'by-date': string }
  }
  bodyMeasurements: {
    key: string
    value: BodyMeasurement
    indexes: { 'by-updated': string; 'by-date': string }
  }
  progressPhotos: {
    key: string
    value: ProgressPhoto
    indexes: { 'by-updated': string; 'by-date': string }
  }
  cardioSessions: {
    key: string
    value: CardioSession
    indexes: { 'by-updated': string; 'by-date': string }
  }
}

let dbPromise: Promise<IDBPDatabase<FitLogDB>> | null = null

export function getDB(): Promise<IDBPDatabase<FitLogDB>> {
  if (!dbPromise) {
    dbPromise = openDB<FitLogDB>(DB_NAME, DB_VERSION, {
      upgrade(db, oldVersion) {
        if (oldVersion < 1) {
          const gymStore = db.createObjectStore('gymProfiles', { keyPath: 'id' })
          gymStore.createIndex('by-updated', 'updated_at')

          const exStore = db.createObjectStore('exercises', { keyPath: 'id' })
          exStore.createIndex('by-updated', 'updated_at')
          exStore.createIndex('by-muscle', 'muscleGroup')

          const routineStore = db.createObjectStore('routines', { keyPath: 'id' })
          routineStore.createIndex('by-updated', 'updated_at')

          const sessionStore = db.createObjectStore('workoutSessions', {
            keyPath: 'id',
          })
          sessionStore.createIndex('by-updated', 'updated_at')
          sessionStore.createIndex('by-status', 'status')
          sessionStore.createIndex('by-started', 'startedAt')

          const outboxStore = db.createObjectStore('syncOutbox', {
            keyPath: 'id',
          })
          outboxStore.createIndex('by-created', 'created_at')
        }
        if (oldVersion < 2) {
          const foodStore = db.createObjectStore('foodItems', { keyPath: 'id' })
          foodStore.createIndex('by-updated', 'updated_at')

          const mealStore = db.createObjectStore('mealLogs', { keyPath: 'id' })
          mealStore.createIndex('by-updated', 'updated_at')
          mealStore.createIndex('by-date', 'date')

          const goalStore = db.createObjectStore('nutritionGoals', {
            keyPath: 'id',
          })
          goalStore.createIndex('by-updated', 'updated_at')

          const weightStore = db.createObjectStore('weightLogs', {
            keyPath: 'id',
          })
          weightStore.createIndex('by-updated', 'updated_at')
          weightStore.createIndex('by-date', 'date')
        }
        if (oldVersion < 3) {
          const bodyStore = db.createObjectStore('bodyMeasurements', {
            keyPath: 'id',
          })
          bodyStore.createIndex('by-updated', 'updated_at')
          bodyStore.createIndex('by-date', 'date')

          const photoStore = db.createObjectStore('progressPhotos', {
            keyPath: 'id',
          })
          photoStore.createIndex('by-updated', 'updated_at')
          photoStore.createIndex('by-date', 'date')

          const cardioStore = db.createObjectStore('cardioSessions', {
            keyPath: 'id',
          })
          cardioStore.createIndex('by-updated', 'updated_at')
          cardioStore.createIndex('by-date', 'date')
        }
      },
    })
  }
  return dbPromise
}

export async function requestPersistentStorage(): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
    try {
      const persisted = await navigator.storage.persisted()
      if (persisted) return true
      return await navigator.storage.persist()
    } catch {
      return false
    }
  }
  return false
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
}

export function nowISO(): string {
  return new Date().toISOString()
}

export async function getAllActive<T extends BaseEntity>(
  storeName: SyncEntityName
): Promise<T[]> {
  const db = await getDB()
  const all = (await db.getAll(storeName)) as unknown as T[]
  return all.filter((item) => item.deleted_at === null)
}

export async function upsertEntity<T extends BaseEntity>(
  storeName: SyncEntityName,
  entity: T,
  enqueueSync = true
): Promise<T> {
  const db = await getDB()
  const updated: T = {
    ...entity,
    updated_at: nowISO(),
  }
  const tx = db.transaction([storeName, 'syncOutbox'], 'readwrite')
  await tx.objectStore(storeName).put(updated as never)
  if (enqueueSync) {
    const outboxItem: SyncOutboxItem = {
      id: createId(),
      entity: storeName,
      entity_id: updated.id,
      action: 'upsert',
      payload: updated,
      created_at: nowISO(),
    }
    await tx.objectStore('syncOutbox').put(outboxItem)
  }
  await tx.done
  return updated
}

export async function softDeleteEntity<T extends BaseEntity>(
  storeName: SyncEntityName,
  id: string
): Promise<void> {
  const db = await getDB()
  const existing = (await db.get(storeName, id)) as T | undefined
  if (!existing) return

  const deleted: T = {
    ...existing,
    deleted_at: nowISO(),
    updated_at: nowISO(),
  }

  const tx = db.transaction([storeName, 'syncOutbox'], 'readwrite')
  await tx.objectStore(storeName).put(deleted as never)
  const outboxItem: SyncOutboxItem = {
    id: createId(),
    entity: storeName,
    entity_id: id,
    action: 'delete',
    payload: deleted,
    created_at: nowISO(),
  }
  await tx.objectStore('syncOutbox').put(outboxItem)
  await tx.done
}

export async function getOutboxCount(): Promise<number> {
  const db = await getDB()
  return db.count('syncOutbox')
}
