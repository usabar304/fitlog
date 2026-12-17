import { useEffect } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { useAppStore } from './store/useAppStore'
import { BottomNav } from './components/BottomNav'
import { HomePage } from './pages/HomePage'
import { WorkoutPage } from './pages/WorkoutPage'
import { RoutinesPage } from './pages/RoutinesPage'
import { ExercisesPage } from './pages/ExercisesPage'
import { HistoryPage } from './pages/HistoryPage'
import { SettingsPage } from './pages/SettingsPage'
import { GymProfilesPage } from './pages/GymProfilesPage'
import { AccountPage } from './pages/AccountPage'
import { NutritionPage } from './pages/NutritionPage'
import { BodyPage } from './pages/BodyPage'
import { SyncStatusBadge } from './components/SyncStatusBadge'

export function App() {
  const initialized = useAppStore((s) => s.initialized)
  const init = useAppStore((s) => s.init)

  useEffect(() => {
    void init()
  }, [init])

  if (!initialized) {
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center">
        <div className="text-sm text-neutral-400 animate-pulse">
          Memuat FitLog...
        </div>
      </div>
    )
  }

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 transition-colors">
        <main className="max-w-lg mx-auto px-4 pt-4">
          <SyncStatusBadge />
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
        </main>
        <BottomNav />
      </div>
    </BrowserRouter>
  )
}

export default App
