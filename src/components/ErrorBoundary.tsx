import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RefreshCw, Download } from 'lucide-react'
import { getAllActive } from '../lib/db'
import type {
  Exercise,
  GymProfile,
  Routine,
  WorkoutSession,
} from '../types'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    errorMessage: '',
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      errorMessage: error.message || 'Terjadi kesalahan tak terduga.',
    }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('FitLog ErrorBoundary:', error, info)
  }

  handleEmergencyExport = async () => {
    try {
      const [gymProfiles, exercises, routines, workoutSessions] =
        await Promise.all([
          getAllActive<GymProfile>('gymProfiles'),
          getAllActive<Exercise>('exercises'),
          getAllActive<Routine>('routines'),
          getAllActive<WorkoutSession>('workoutSessions'),
        ])
      const blob = new Blob(
        [
          JSON.stringify(
            {
              version: 1,
              exportedAt: new Date().toISOString(),
              gymProfiles,
              exercises,
              routines,
              workoutSessions,
            },
            null,
            2
          ),
        ],
        { type: 'application/json' }
      )
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `fitlog-emergency-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      // ignore
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-neutral-900 border border-neutral-800 rounded-2xl p-6 space-y-4 text-center">
            <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
            <h1 className="text-lg font-bold">Ups, terjadi kesalahan</h1>
            <p className="text-xs text-neutral-400">
              {this.state.errorMessage}
            </p>
            <div className="space-y-2 pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-emerald-500 text-neutral-950 font-semibold text-sm min-h-[44px]"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Muat Ulang Aplikasi</span>
              </button>
              <button
                type="button"
                onClick={this.handleEmergencyExport}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-neutral-700 text-neutral-200 font-semibold text-xs min-h-[44px]"
              >
                <Download className="w-4 h-4" />
                <span>Export Data Darurat (JSON)</span>
              </button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
