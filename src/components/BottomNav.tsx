import { NavLink } from 'react-router-dom'
import { Dumbbell, ListChecks, BookOpen, History, Settings } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'

const NAV_ITEMS = [
  { to: '/', label: 'Workout', icon: Dumbbell },
  { to: '/routines', label: 'Rutinitas', icon: ListChecks },
  { to: '/exercises', label: 'Latihan', icon: BookOpen },
  { to: '/history', label: 'Riwayat', icon: History },
  { to: '/settings', label: 'Pengaturan', icon: Settings },
]

export function BottomNav() {
  const activeWorkout = useAppStore((s) => s.activeWorkout)

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md"
    >
      <div className="max-w-lg mx-auto flex items-center justify-around h-16 px-1">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `relative flex flex-col items-center justify-center min-w-[56px] min-h-[44px] px-2 py-1 rounded-xl text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200'
              }`
            }
          >
            <div className="relative">
              <Icon className="w-5 h-5" />
              {to === '/' && activeWorkout && (
                <span
                  className="absolute -top-1 -right-1.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-neutral-950"
                  title="Workout aktif"
                />
              )}
            </div>
            <span className="mt-0.5">{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
