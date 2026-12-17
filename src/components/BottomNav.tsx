import { NavLink } from 'react-router-dom'
import { Home, Dumbbell, Utensils, History, Settings } from 'lucide-react'
import { useAppStore } from '../store/useAppStore'
import { useTranslation } from '../lib/i18n'

export function BottomNav() {
  const activeWorkout = useAppStore((s) => s.activeWorkout)
  const { t } = useTranslation()

  const navItems = [
    { to: '/', label: t('nav_home'), icon: Home },
    { to: '/workout', label: t('nav_workout'), icon: Dumbbell },
    { to: '/nutrition', label: t('nav_nutrition'), icon: Utensils },
    { to: '/history', label: t('nav_history'), icon: History },
    { to: '/settings', label: t('nav_settings'), icon: Settings },
  ]

  return (
    <nav
      aria-label="Navigasi Utama"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-neutral-200 dark:border-neutral-800 bg-white/95 dark:bg-neutral-950/95 backdrop-blur-md"
    >
      <div className="max-w-lg mx-auto flex items-center justify-around h-16 px-1">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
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
              {to === '/workout' && activeWorkout && (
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
