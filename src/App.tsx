import { lazy, Suspense, useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { useAppStore } from './store/useAppStore'
import { BottomNav } from './components/BottomNav'
import { SyncStatusBadge } from './components/SyncStatusBadge'
import { ErrorBoundary } from './components/ErrorBoundary'
import { HomePage } from './pages/HomePage'

const WorkoutPage = lazy(() =>
  import('./pages/WorkoutPage').then((m) => ({ default: m.WorkoutPage }))
)
const RoutinesPage = lazy(() =>
  import('./pages/RoutinesPage').then((m) => ({ default: m.RoutinesPage }))
)
const ExercisesPage = lazy(() =>
  import('./pages/ExercisesPage').then((m) => ({ default: m.ExercisesPage }))
)
const HistoryPage = lazy(() =>
  import('./pages/HistoryPage').then((m) => ({ default: m.HistoryPage }))
)
const SettingsPage = lazy(() =>
  import('./pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
)
const GymProfilesPage = lazy(() =>
  import('./pages/GymProfilesPage').then((m) => ({
    default: m.GymProfilesPage,
  }))
)
const AccountPage = lazy(() =>
  import('./pages/AccountPage').then((m) => ({ default: m.AccountPage }))
)
const NutritionPage = lazy(() =>
  import('./pages/NutritionPage').then((m) => ({ default: m.NutritionPage }))
)
const BodyPage = lazy(() =>
  import('./pages/BodyPage').then((m) => ({ default: m.BodyPage }))
)

export function App() {
  const initialized = useAppStore((s) => s.initialized)
  const init = useAppStore((s) => s.init)

  useEffect(() => {
    void init()
  }, [init])

  if (!initialized) {
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col items-center justify-center gap-3 transition-opacity duration-300">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center animate-pulse">
          <svg
            viewBox="0 0 24 24"
            className="w-6 h-6 text-emerald-500 fill-current"
            aria-hidden="true"
          >
            <path d="M13 2L4.5 13.5H11L9.5 22L19.5 10.5H13L13 2Z" />
          </svg>
        </div>
        <div className="text-xs font-medium text-neutral-400 tracking-wide">
          Memuat FitLog...
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors">
          <main className="max-w-lg mx-auto px-4 pt-4">
            <SyncStatusBadge />
            <Suspense
              fallback={
                <div className="py-12 text-center text-xs text-neutral-500 animate-pulse">
                  Memuat halaman...
                </div>
              }
            >
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/workout" element={<WorkoutPage />} />
                <Route path="/routines" element={<RoutinesPage />} />
                <Route path="/exercises" element={<ExercisesPage />} />
                <Route path="/history" element={<HistoryPage />} />
                <Route path="/settings" element={<SettingsPage />} />
                <Route path="/gyms" element={<GymProfilesPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/nutrition" element={<NutritionPage />} />
                <Route path="/body" element={<BodyPage />} />
              </Routes>
            </Suspense>
          </main>
          <BottomNav />
        </div>
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
