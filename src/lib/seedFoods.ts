import type { FoodItem } from '../types'
import { getDB, nowISO } from './db'

interface SeedFoodDef {
  id: string
  name: string
  servingLabel: string
  calories: number
  protein: number
  carbs: number
  fat: number
}

const SEED_FOODS: SeedFoodDef[] = [
  { id: 'food-nasi-putih', name: 'Nasi Putih', servingLabel: '100g', calories: 130, protein: 2.7, carbs: 28, fat: 0.3 },
  { id: 'food-nasi-merah', name: 'Nasi Merah', servingLabel: '100g', calories: 111, protein: 2.6, carbs: 23, fat: 0.9 },
  { id: 'food-dada-ayam', name: 'Dada Ayam Panggang', servingLabel: '100g', calories: 165, protein: 31, carbs: 0, fat: 3.6 },
  { id: 'food-paha-ayam', name: 'Paha Ayam Tanpa Kulit', servingLabel: '100g', calories: 177, protein: 24, carbs: 0, fat: 8.2 },
  { id: 'food-telur-rebus', name: 'Telur Ayam Rebus', servingLabel: '1 butir (50g)', calories: 72, protein: 6.3, carbs: 0.4, fat: 4.8 },
  { id: 'food-putih-telur', name: 'Putih Telur', servingLabel: '100g', calories: 52, protein: 11, carbs: 0.7, fat: 0.2 },
  { id: 'food-tempe', name: 'Tempe Goreng/Panggang', servingLabel: '100g', calories: 193, protein: 19, carbs: 9.4, fat: 11 },
  { id: 'food-tahu', name: 'Tahu Putih', servingLabel: '100g', calories: 76, protein: 8, carbs: 1.9, fat: 4.8 },
  { id: 'food-ikan-kembung', name: 'Ikan Kembung', servingLabel: '100g', calories: 167, protein: 21, carbs: 0, fat: 9 },
  { id: 'food-ikan-tuna', name: 'Ikan Tuna Kaleng (Air)', servingLabel: '100g', calories: 116, protein: 25.5, carbs: 0, fat: 0.8 },
  { id: 'food-daging-sapi', name: 'Daging Sapi Has Dalam', servingLabel: '100g', calories: 217, protein: 26, carbs: 0, fat: 12 },
  { id: 'food-whey', name: 'Whey Protein Isolate', servingLabel: '1 scoop (30g)', calories: 120, protein: 25, carbs: 2, fat: 1 },
  { id: 'food-pisang', name: 'Pisang Cavendish', servingLabel: '1 buah (118g)', calories: 105, protein: 1.3, carbs: 27, fat: 0.4 },
  { id: 'food-apel', name: 'Apel Merah', servingLabel: '1 buah (150g)', calories: 78, protein: 0.4, carbs: 21, fat: 0.3 },
  { id: 'food-oatmeal', name: 'Rolled Oats', servingLabel: '40g', calories: 150, protein: 5, carbs: 27, fat: 3 },
  { id: 'food-roti-gandum', name: 'Roti Gandum Utuh', servingLabel: '2 lembar (60g)', calories: 150, protein: 6, carbs: 26, fat: 2.5 },
  { id: 'food-ubi', name: 'Ubi Jalar Rebus', servingLabel: '100g', calories: 86, protein: 1.6, carbs: 20, fat: 0.1 },
  { id: 'food-kentang', name: 'Kentang Rebus', servingLabel: '100g', calories: 87, protein: 1.9, carbs: 20, fat: 0.1 },
  { id: 'food-susu-skim', name: 'Susu UHT Low Fat', servingLabel: '250ml', calories: 110, protein: 8, carbs: 12, fat: 3 },
  { id: 'food-greek-yogurt', name: 'Greek Yogurt Plain', servingLabel: '150g', calories: 90, protein: 15, carbs: 5, fat: 0.5 },
  { id: 'food-selai-kacang', name: 'Selai Kacang', servingLabel: '1 sdm (16g)', calories: 94, protein: 4, carbs: 3.2, fat: 8 },
  { id: 'food-almond', name: 'Kacang Almond', servingLabel: '28g', calories: 164, protein: 6, carbs: 6, fat: 14 },
  { id: 'food-alpukat', name: 'Alpukat', servingLabel: '100g', calories: 160, protein: 2, carbs: 8.5, fat: 14.7 },
  { id: 'food-brokoli', name: 'Brokoli Rebus', servingLabel: '100g', calories: 35, protein: 2.4, carbs: 7.2, fat: 0.4 },
  { id: 'food-bayam', name: 'Sayur Bayam', servingLabel: '100g', calories: 23, protein: 2.9, carbs: 3.6, fat: 0.4 },
  { id: 'food-gado-gado', name: 'Gado-Gado (1 porsi)', servingLabel: '1 porsi', calories: 350, protein: 14, carbs: 32, fat: 18 },
  { id: 'food-soto-ayam', name: 'Soto Ayam (tanpa nasi)', servingLabel: '1 mangkuk', calories: 240, protein: 18, carbs: 14, fat: 12 },
  { id: 'food-mie-instan', name: 'Mie Instan Goreng', servingLabel: '1 bungkus', calories: 380, protein: 8, carbs: 54, fat: 14 },
  { id: 'food-kopi-hitam', name: 'Kopi Hitam Tanpa Gula', servingLabel: '1 gelas', calories: 2, protein: 0.3, carbs: 0, fat: 0 },
  { id: 'food-minyak-zaitun', name: 'Minyak Zaitun / Kelapa', servingLabel: '1 sdm (14g)', calories: 120, protein: 0, carbs: 0, fat: 14 },
]

export async function seedInitialFoods(): Promise<void> {
  const db = await getDB()
  const count = await db.count('foodItems')
  if (count > 0) return

  const ts = nowISO()
  const tx = db.transaction('foodItems', 'readwrite')
  for (const def of SEED_FOODS) {
    const item: FoodItem = {
      ...def,
      user_id: null,
      created_at: ts,
      updated_at: ts,
      deleted_at: null,
      isCustom: false,
    }
    await tx.objectStore('foodItems').put(item)
  }
  await tx.done
}
