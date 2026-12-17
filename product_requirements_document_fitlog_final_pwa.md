# Product Requirements Document (PRD) — FitLog (PWA)

| Informasi Dokumen | Detail |
| :--- | :--- |
| **Nama Produk** | FitLog |
| **Versi Dokumen** | 3.0 (Final — Selaras FitLog-Daftar-Fitur.pdf) |
| **Arsitektur** | Local-First PWA (React 18 + Vite + IndexedDB + Supabase) |
| **Platform** | Mobile-First Web App (Installable PWA di Android & iOS) |

---

## 1. Ringkasan Produk
**FitLog** adalah web app (PWA) *mobile-first* untuk mencatat latihan beban, mengelola beberapa lokasi gym (termasuk *home gym*), serta melacak kalori dan makro untuk tujuan diet (*cut*) maupun *bulking*. Menggunakan arsitektur **local-first** (cepat & *offline* di IndexedDB) dengan sinkronisasi *cloud* ke Supabase agar data **tidak pernah hilang** saat pengguna keluar dari website, menutup aplikasi, membersihkan browser, atau berganti perangkat.

## 2. Tech Stack
*   **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, Zustand, Recharts
*   **Offline & Lokal:** IndexedDB (library `idb`), PWA via `vite-plugin-pwa`
*   **Cloud & Backend:** Supabase (Auth Magic Link / Google opsional, Postgres + Row Level Security, Storage privat)
*   **Hosting:** Vercel + GitHub (deploy otomatis setiap push)

## 3. Prinsip Utama: Anti Data Hilang (Wajib)
1.  **Lapis 1 (Auto-Save Lokal Instan):** Setiap perubahan set (beban, repetisi, RPE, centang selesai) langsung ditulis ke **IndexedDB (`idb`)**, bukan hanya di state memori React/Zustand.
2.  **Lapis 2 (Persistent Storage):** Aplikasi otomatis memanggil `navigator.storage.persist()` saat pertama kali dijalankan agar browser tidak membuang data IndexedDB secara sepihak.
3.  **Lapis 3 (Cloud Sync Outbox):** Setiap perubahan data masuk ke antrean `syncOutbox` dan otomatis dikirim ke **Supabase Postgres** saat online & login (serta langsung dipicu saat tombol **"Selesai Workout"** ditekan).
4.  **Lapis 4 (Backup Manual):** Tersedia fitur **Export & Import JSON** (dan CSV) serta pengingat backup tiap 14 hari.

## 4. Di Luar Cakupan Versi Ini
*   SEO, landing page, dan halaman promosi
*   Rilis native ke Google Play Store atau Apple App Store
*   Fitur sosial (follow, feed, leaderboard) dan notifikasi push
*   Integrasi Google Fit, Apple Health, sensor jam tangan, serta Pelatih AI

## 5. Roadmap & Cakupan Fitur (Tahap P1–P7)

### P1 — Workout + Profil Gym (Core)
*   **Multi-Profil Gym:** Home Gym, gym komersial, hotel, outdoor; checklist peralatan; berat dumbbell & plat custom untuk home gym; pemilih gym aktif di layar workout; saran pengganti latihan otomatis; filter riwayat & PR per gym.
*   **Active Workout Logger:** Mulai kosong atau dari rutinitas; catat beban, rep, RPE opsional, tipe set (normal, warm-up, drop, failure); autofill `Previous: 60kg x 8`; rest timer otomatis (90s, ±15s, skip); durasi & volume *live*; deteksi PR (beban maks & 1RM); draft *auto-save*; saran beban berikutnya berbasis aturan.
*   **Rutinitas & Library:** CRUD + duplikat rutinitas; program siap pakai (Push/Pull/Legs, Full Body 3x, Beginner Dumbbell Only); ~40 latihan awal + custom; halaman detail latihan (PR, riwayat, grafik progres).
*   **Riwayat, UX Dasar & Backup:** Daftar/detail workout (edit/hapus); grafik 1RM/volume/beban maks; mode gelap (default)/terang; satuan kg/lb; navigasi tab bawah; export/import JSON & CSV.

### P5 — Akun + Cloud Sync (Wajib Dikerjakan Setelah P1)
*   Auth magic link email (Google sign-in opsional); mode tamu dengan banner peringatan bahwa data hanya tersimpan lokal.
*   Sinkronisasi *local-first*: antrean *outbox*, *last-write-wins* (`updated_at`), *soft delete* (`deleted_at`), indikator status sync (*Synced / Syncing / Offline*).
*   Migrasi data lokal ke akun saat login pertama & unduh semua data saat login di perangkat baru.
*   Supabase Row Level Security (RLS) di semua tabel; `navigator.storage.persist()`; backup JSON otomatis & pengingat backup tiap 14 hari.
*   Sinkronisasi foto progres ke Supabase Storage privat (opsional, *opt-in* oleh pengguna).
*   Pengaturan akun: lihat email, waktu sync terakhir, sign out, dan hapus akun + seluruh data cloud (konfirmasi ganda).

### P2 — Pelacak Kalori & Nutrisi (Cut & Bulking)
*   Onboarding data diri (jenis kelamin, usia, tinggi, berat, aktivitas) & mode tujuan (Cut, Maintain, Lean Bulk, Bulk).
*   BMR (Mifflin-St Jeor), TDEE, dan target makro otomatis (protein 1.8–2.2 g/kg, lemak 25%, karbo sisanya — semua bisa diedit).
*   Batas aman: kalori tidak boleh di bawah 1.200 kcal (wanita) / 1.500 kcal (pria) + disclaimer bukan nasihat medis.
*   Buku harian makanan (Sarapan, Makan Siang, Makan Malam, Camilan), ~60 makanan awal (termasuk makanan Indonesia), custom, favorit, terbaru, salin menu kemarin, quick-add kalori.
*   Ringkasan harian (sisa kalori, makro, penghitung air minum), log berat badan + *moving average* 7 hari, check-in mingguan (±100–200 kcal), opsi kalori berbeda hari latihan vs istirahat.

### P3 — Polish & Efisiensi Logger
*   Plate calculator, warm-up generator (3–4 set otomatis), superset, ganti latihan di tengah sesi, Wake Lock layar + getar/bunyi saat timer habis.
*   Halaman Home (sisa kalori, latihan berikutnya, streak, berat terakhir, tombol cepat Start Workout & Log Meal).
*   Onboarding 3 layar (tujuan, gym pertama, setup nutrisi), Bahasa Indonesia & Inggris (i18n), empty state, skeleton loading, toast, dialog konfirmasi hapus, halaman privasi & disclaimer kesehatan.

### P4 — Fitur Menengah (Analitik, Tubuh & Barcode)
*   Ukuran tubuh (dada, pinggang, pinggul, lengan, paha) + grafik; foto progres (depan/samping/belakang) lokal + slider sebelum/sesudah; pencatatan cardio (estimasi kalori MET, durasi, jarak, langkah).
*   Volume mingguan per otot, streak, heatmap otot SVG (7 hari terakhir), share ringkasan workout sebagai gambar (Web Share / unduh), saran minggu deload.
*   Pencapaian/badge (PR pertama, streak 7 & 30 hari, total volume 10 ton, 100 workout).
*   Pencarian Open Food Facts & scan barcode kamera (dengan cadangan input manual).

### P7 — Kualitas Teknis, Tes & Keamanan
*   Migrasi skema IndexedDB berversi, Error Boundary dengan tombol darurat **"Export my data"**, notifikasi "versi baru tersedia" untuk update PWA.
*   Performa (*code splitting*, *lazy-load* grafik, virtualisasi daftar), aksesibilitas (ARIA, fokus keyboard, reduced motion, font 200%).
*   Validasi & sanitasi ketat untuk import JSON, tes unit Vitest (1RM, PR, TDEE/makro, saran beban, validasi import), 1 tes E2E Playwright.
*   GitHub Actions (lint, test, build) & security headers (CSP) di `vercel.json`.

### P6 — Fitur Lanjutan (Opsional / Fase Akhir)
*   Drag & drop urutan latihan, undo set terhapus, jadwal mingguan (status terlewat/selesai, target/minggu).
*   Program progresif (Linear, Double Progression, 5/3/1) + deteksi stagnasi & deload; ~100 demo gambar/instruksi latihan; level kekuatan (Beginner–Advanced); rekap mingguan/bulanan.
*   Resep (makro/porsi), template menu, daftar belanja otomatis, serat/gula/natrium, pengingat air, timer puasa (*intermittent fasting*), fase diet (maintenance/refeed), Adaptive TDEE.
*   Check-in kesiapan (tidur, nyeri, energi), catatan cedera, checklist suplemen, log tidur 7 hari.