import { useState } from 'react'
import {
  ArrowLeft,
  Mail,
  LogOut,
  Trash2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { deleteAllCloudData } from '../lib/sync'

const LAST_BACKUP_KEY = 'fitlog-last-backup-at'

function needsBackupReminder(): boolean {
  try {
    const raw = localStorage.getItem(LAST_BACKUP_KEY)
    if (!raw) return true
    const days =
      (Date.now() - new Date(raw).getTime()) / (1000 * 60 * 60 * 24)
    return days >= 14
  } catch {
    return false
  }
}

export function AccountPage() {
  const navigate = useNavigate()
  const { user, lastSyncAt, syncStatus, triggerSync, signOut } = useAppStore()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [deleteStep, setDeleteStep] = useState<0 | 1 | 2>(0)

  const showBackupReminder = needsBackupReminder()

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!supabase || !email.trim()) return
    setLoading(true)
    setMessage(null)
    setErrorMsg(null)
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    })
    setLoading(false)
    if (error) {
      setErrorMsg(error.message)
    } else {
      setMessage('Magic Link telah dikirim! Cek inbox atau folder spam emailmu.')
    }
  }

  const handleGoogleSignIn = async () => {
    if (!supabase) return
    setLoading(true)
    setErrorMsg(null)
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    })
    setLoading(false)
    if (error) setErrorMsg(error.message)
  }

  const handleDeleteCloudAndSignOut = async () => {
    if (!user) return
    setLoading(true)
    try {
      await deleteAllCloudData(user.id)
      await signOut()
      setDeleteStep(0)
      setMessage('Seluruh data cloud telah dihapus dan akun keluar.')
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menghapus data cloud.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-4 pb-24">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="p-2 -ml-2 rounded-xl hover:bg-neutral-100 dark:hover:bg-neutral-800 min-w-[44px] min-h-[44px] flex items-center justify-center"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold">Akun & Cloud Sync</h1>
      </div>

      {showBackupReminder && (
        <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-500 flex items-center justify-between gap-2">
          <span>
            Pengingat 14 hari: Jangan lupa unduh backup JSON di Pengaturan.
          </span>
          <button
            type="button"
            onClick={() => navigate('/settings')}
            className="font-semibold underline shrink-0"
          >
            Backup
          </button>
        </div>
      )}

      {message && (
        <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs text-emerald-500 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-400">
          {errorMsg}
        </div>
      )}

      {!isSupabaseConfigured ? (
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-xs text-neutral-500 space-y-2">
          <p className="font-semibold text-neutral-900 dark:text-neutral-100">
            Supabase Belum Dikonfigurasi
          </p>
          <p>
            Tambahkan <code>VITE_SUPABASE_URL</code> dan{' '}
            <code>VITE_SUPABASE_ANON_KEY</code> di file <code>.env</code> untuk
            mengaktifkan Cloud Sync. Saat ini aplikasi berjalan aman dalam Mode
            Tamu (lokal IndexedDB).
          </p>
        </div>
      ) : user ? (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-3">
            <div>
              <div className="text-xs text-neutral-500">Email Terhubung</div>
              <div className="text-sm font-semibold mt-0.5">{user.email}</div>
            </div>
            <div>
              <div className="text-xs text-neutral-500">Sinkronisasi Terakhir</div>
              <div className="text-xs font-medium mt-0.5">
                {lastSyncAt
                  ? new Date(lastSyncAt).toLocaleString('id-ID')
                  : 'Belum pernah'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void triggerSync()}
              disabled={syncStatus === 'syncing'}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
            >
              <RefreshCw
                className={`w-4 h-4 ${
                  syncStatus === 'syncing' ? 'animate-spin' : ''
                }`}
              />
              <span>
                {syncStatus === 'syncing'
                  ? 'Menyinkronkan...'
                  : 'Sinkronkan Sekarang'}
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => void signOut()}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-sm font-semibold min-h-[44px]"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>

          <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/20 space-y-3">
            <div className="flex items-center gap-2 text-red-500 text-sm font-semibold">
              <AlertTriangle className="w-4 h-4" />
              <span>Zona Berbahaya</span>
            </div>
            {deleteStep === 0 && (
              <button
                type="button"
                onClick={() => setDeleteStep(1)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-red-500/40 text-red-500 text-xs font-semibold min-h-[44px]"
              >
                <Trash2 className="w-4 h-4" />
                <span>Hapus Akun & Seluruh Data Cloud</span>
              </button>
            )}
            {deleteStep === 1 && (
              <div className="space-y-2">
                <p className="text-xs text-red-400">
                  Konfirmasi 1/2: Semua data gym, latihan, rutinitas, dan riwayat
                  di cloud akan dihapus permanen. Lanjutkan?
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteStep(0)}
                    className="flex-1 py-2 rounded-xl bg-neutral-800 text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteStep(2)}
                    className="flex-1 py-2 rounded-xl bg-red-500 text-white text-xs font-semibold"
                  >
                    Ya, Lanjutkan
                  </button>
                </div>
              </div>
            )}
            {deleteStep === 2 && (
              <div className="space-y-2">
                <p className="text-xs text-red-400 font-semibold">
                  Konfirmasi 2/2: Tindakan ini tidak dapat dibatalkan!
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setDeleteStep(0)}
                    className="flex-1 py-2 rounded-xl bg-neutral-800 text-xs"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={handleDeleteCloudAndSignOut}
                    className="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
                  >
                    Hapus Permanen
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 space-y-4">
          <p className="text-xs text-neutral-500">
            Masuk untuk mencadangkan data ke cloud dan sinkronisasi antar
            perangkat. Data lokalmu akan otomatis digabungkan saat login.
          </p>
          <form onSubmit={handleMagicLink} className="space-y-3">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full px-3 py-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
            >
              <Mail className="w-4 h-4" />
              <span>{loading ? 'Mengirim...' : 'Kirim Magic Link'}</span>
            </button>
          </form>

          <div className="relative flex py-1 items-center">
            <div className="grow border-t border-neutral-200 dark:border-neutral-800" />
            <span className="shrink mx-3 text-[11px] text-neutral-400">
              atau
            </span>
            <div className="grow border-t border-neutral-200 dark:border-neutral-800" />
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={handleGoogleSignIn}
            className="w-full py-2.5 rounded-xl border border-neutral-200 dark:border-neutral-700 text-sm font-medium min-h-[44px]"
          >
            Masuk dengan Google
          </button>
        </div>
      )}
    </div>
  )
}
