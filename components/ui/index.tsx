'use client'
import { X } from 'lucide-react'
import { ReactNode } from 'react'
import clsx from 'clsx'

/* ── Modal ──────────────────────────────────────────────────── */
export function Modal({
  open, onClose, title, children, width = 'max-w-lg',
}: {
  open: boolean; onClose: () => void; title: string; children: ReactNode; width?: string
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
      <div className={clsx('relative bg-white rounded-2xl shadow-xl w-full', width)}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">{title}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-slate-600 transition">
            <X size={18} />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}

/* ── StatCard ────────────────────────────────────────────────── */
export function StatCard({
  label, value, icon: Icon, color = 'teal', sub,
}: {
  label: string; value: string | number; icon: any; color?: string; sub?: string
}) {
  const colors: Record<string, string> = {
    teal:   'bg-primary-50 text-primary-600',
    green:  'bg-emerald-50 text-emerald-600',
    amber:  'bg-amber-50 text-amber-600',
    red:    'bg-red-50 text-red-600',
    blue:   'bg-blue-50 text-blue-600',
    purple: 'bg-purple-50 text-purple-600',
  }
  return (
    <div className="card p-5 flex items-start gap-4">
      <div className={clsx('w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0', colors[color])}>
        <Icon size={20} />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
        <p className="text-2xl font-bold text-slate-800 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

/* ── FormField ───────────────────────────────────────────────── */
export function FormField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      {children}
    </div>
  )
}

/* ── Empty State ─────────────────────────────────────────────── */
export function Empty({ message = 'No data found' }: { message?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-slate-400">
      <svg width="48" height="48" viewBox="0 0 48 48" fill="none" className="mb-3 opacity-40">
        <rect x="8" y="12" width="32" height="28" rx="3" stroke="currentColor" strokeWidth="2" />
        <path d="M16 20h16M16 26h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <p className="text-sm">{message}</p>
    </div>
  )
}

/* ── Spinner ─────────────────────────────────────────────────── */
export function Spinner() {
  return (
    <div className="flex items-center justify-center py-16">
      <div className="w-8 h-8 border-3 border-primary-200 border-t-primary-500 rounded-full animate-spin" />
    </div>
  )
}

/* ── Badge ───────────────────────────────────────────────────── */
export function Badge({ children, variant }: { children: ReactNode; variant: string }) {
  return <span className={`badge badge-${variant}`}>{children}</span>
}
