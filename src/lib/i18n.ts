import { useAppStore } from '../store/useAppStore'
import type { Language } from '../types'

const DICTIONARY = {
  id: {
    nav_home: 'Home',
    nav_log: 'Catat',
    nav_history: 'Riwayat',
    nav_settings: 'Pengaturan',
    home_greeting: 'Pantau kalori & protein harianmu',
    home_log_meal: 'Catat Manual',
    home_remaining_cal: 'Sisa Kalori Hari Ini',
    home_protein_today: 'Progres Protein Hari Ini',
    home_meals_today: 'Makanan Hari Ini',
    home_no_meals: 'Belum ada makanan tercatat hari ini. Scan foto atau catat manual!',
    settings_title: 'Pengaturan',
    settings_language: 'Bahasa',
  },
  en: {
    nav_home: 'Home',
    nav_log: 'Log',
    nav_history: 'History',
    nav_settings: 'Settings',
    home_greeting: 'Track your daily calories & protein',
    home_log_meal: 'Log Manually',
    home_remaining_cal: 'Remaining Calories',
    home_protein_today: 'Daily Protein Progress',
    home_meals_today: "Today's Meals",
    home_no_meals: 'No meals logged today. Scan a photo or add manually!',
    settings_title: 'Settings',
    settings_language: 'Language',
  },
} as const

export type TranslationKey = keyof (typeof DICTIONARY)['id']

export function useTranslation() {
  const language: Language = useAppStore((s) => s.settings.language)
  const t = (key: TranslationKey): string =>
    DICTIONARY[language]?.[key] ?? DICTIONARY.id[key]
  return { t, language }
}
