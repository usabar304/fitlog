# SKILLS.md — Engineering Rules & Standards for FitLog

Dokumen ini adalah panduan teknis **wajib** bagi agen AI (Google Antigravity IDE) maupun pengembang manusia saat membangun aplikasi **FitLog** menggunakan React 18, Vite, IndexedDB (`idb`), dan Supabase.

## 1. Peran & Konteks
Bertindaklah sebagai **Senior Frontend & Local-First PWA Engineer** yang mengutamakan kecepatan antarmuka (*mobile-first*), keamanan data pengguna (*zero data loss*), dan kode TypeScript yang bersih serta mudah dirawat.

## 2. Aturan Arsitektur Local-First & Anti Data Hilang (WAJIB)
*   **Single Source of Truth Lokal:** Semua operasi baca/tulis UI dilakukan ke **IndexedDB (`idb`)** terlebih dahulu agar instan dan berfungsi penuh secara *offline*.
*   **Auto-Save Instan:** Setiap perubahan input pada Active Workout Logger (beban, repetisi, RPE, tipe set, centang selesai) harus langsung di-*persist* ke IndexedDB — **dilarang** hanya menyimpannya di React state atau Zustand in-memory.
*   **Metadata Sinkronisasi di Setiap Entitas:** Setiap record pada tabel sinkronisasi wajib memiliki field berikut:
    *   `id: string` (UUID v4)
    *   `user_id: string | null`
    *   `created_at: string` (ISO-8601)
    *   `updated_at: string` (ISO-8601 — dipakai untuk resolusi konflik *last-write-wins*)
    *   `deleted_at: string | null` (*soft delete* — jangan langsung menghapus baris sebelum tersinkron ke cloud)
*   **Antrean Outbox (`syncOutbox`):** Setiap operasi create, update, dan soft-delete lokal wajib mencatat job ke object store `syncOutbox` di IndexedDB.
*   **Pemicu Sinkronisasi:** Panggil `push()` ke Supabase saat tombol **"Selesai Workout"** ditekan, saat event browser `online` terjadi, dan saat aplikasi dibuka kembali (jika user sudah login).
*   **Persistent Storage:** Panggil `navigator.storage.persist()` saat inisialisasi aplikasi agar browser tidak menghapus IndexedDB saat penyimpanan perangkat menipis.
*   **Privasi Data Sensitif:** Foto progres dan ukuran tubuh disimpan **lokal secara default**. Jangan unggah ke Supabase Storage kecuali pengguna mengaktifkan opsi *cloud backup* foto secara eksplisit.

## 3. Aturan UI/UX & Aksesibilitas
*   **Tema:** **Dark Mode default** (`bg-neutral-950`, kartu `bg-neutral-900`, aksen `emerald-500`) dengan dukungan Light Mode.
*   **Mobile-First:** Lebar konten utama terpusat nyaman di layar ponsel (`max-w-lg mx-auto`), navigasi tab bawah (*bottom nav*), dan *touch target* minimal 44px.
*   **Konsistensi Satuan:** Semua angka berat, ukuran tubuh, kalori, dan makro harus mengikuti pengaturan satuan pengguna (`kg` / `lb`).
*   **Disclaimer Medis:** Fitur kalori, BMR/TDEE, dan nutrisi wajib menampilkan catatan singkat bahwa angka bersifat panduan umum, bukan nasihat medis.

## 4. Aturan Kualitas Kode & Keamanan
*   Gunakan **strict TypeScript** — hindari penggunaan `any`.
*   Pisahkan logika matematika murni di folder `src/lib/` (estimasi 1RM, deteksi PR, BMR/TDEE/makro, *plate calculator*, *warm-up generator*, saran beban & progresi).
*   **Migrasi Aman:** Jangan pernah menghapus atau mereset data IndexedDB saat memperbarui versi skema — selalu tulis fungsi migrasi di `upgrade(db, oldVersion, newVersion)`.
*   **Validasi Import:** Validasi dan sanitasi seluruh file JSON/CSV yang di-import pengguna (cek skema, batas ukuran, pesan error yang jelas).
*   **Keamanan Cloud:** Pastikan semua tabel di Supabase mengaktifkan **Row Level Security (RLS)** dengan kebijakan `auth.uid() = user_id`.