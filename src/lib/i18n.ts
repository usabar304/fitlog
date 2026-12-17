import { useAppStore } from '../store/useAppStore'
import type { Language } from '../types'

const DICTIONARY = {
  id: {
    nav_home: 'Home',
    nav_workout: 'Workout',
    nav_nutrition: 'Nutrisi',
    nav_history: 'Riwayat',
    nav_settings: 'Pengaturan',
    home_greeting: 'Siap latihan hari ini?',
    home_start_workout: 'Mulai Latihan',
    home_log_meal: 'Catat Makanan',
    home_weekly_streak: 'Streak Mingguan',
    home_weeks: 'minggu',
    home_remaining_cal: 'Sisa Kalori Hari Ini',
    home_protein_today: 'Protein Hari Ini',
    home_last_workout: 'Workout Terakhir',
    home_no_workout: 'Belum ada riwayat workout. Mulai latihan pertamamu!',
    settings_title: 'Pengaturan',
    settings_language: 'Bahasa',
    settings_plate_calc: 'Kalkulator Piring Barbel',
  },
  en: {
    nav_home: 'Home',
    nav_workout: 'Workout',
    nav_nutrition: 'Nutrition',
    nav_history: 'History',
    nav_settings: 'Settings',
    home_greeting: 'Ready to train today?',
    home_start_workout: 'Start Workout',
    home_log_meal: 'Log Meal',
    home_weekly_streak: 'Weekly Streak',
    home_weeks: 'weeks',
    home_remaining_cal: 'Remaining Calories',
    home_protein_today: 'Protein Today',
    home_last_workout: 'Last Workout',
    home_no_workout: 'No workout history yet. Start your first session!',
    settings_title: 'Settings',
    settings_language: 'Language',
    settings_plate_calc: 'Plate Calculator',
  },
} as const

export type TranslationKey = keyof (typeof DICTIONARY)['id']

export function useTranslation() {
  const language: Language = useAppStore((s) => s.settings.language)
  const t = (key: TranslationKey): string =>
    DICTIONARY[language]?.[key] ?? DICTIONARY.id[key]
  return { t, language }
}
