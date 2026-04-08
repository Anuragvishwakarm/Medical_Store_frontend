'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Zap, LayoutDashboard, Pill, Truck, ShoppingCart,
  Users, ClipboardList, CreditCard, Bell, BarChart2, X,
} from 'lucide-react'
import clsx from 'clsx'

const nav = [
  { href: '/',          label: 'POS Counter',  icon: Zap,             highlight: true },
  { href: '/dashboard', label: 'Dashboard',    icon: LayoutDashboard },
  { href: '/medicines', label: 'Medicines',    icon: Pill },
  { href: '/suppliers', label: 'Suppliers',    icon: Truck },
  { href: '/purchases', label: 'Purchases',    icon: ShoppingCart },
  { href: '/customers', label: 'Customers',    icon: Users },
  { href: '/orders',    label: 'Orders',       icon: ClipboardList },
  { href: '/payments',  label: 'Payments',     icon: CreditCard },
  { href: '/alerts',    label: 'Alerts',       icon: Bell },
  { href: '/reports',   label: 'Reports',      icon: BarChart2 },
]

export default function Sidebar({ onClose }: { onClose?: () => void }) {
  const path = usePathname()

  return (
    <aside className="w-60 flex-shrink-0 bg-slate-900 flex flex-col h-screen">
      {/* Logo + close button */}
      <div className="flex items-center justify-between px-4 py-4 border-b border-slate-700">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center flex-shrink-0">
            <Pill size={16} className="text-white" />
          </div>
          <div>
            <p className="text-white font-semibold text-sm leading-none">MedStore</p>
            <p className="text-slate-400 text-xs mt-0.5">Management System</p>
          </div>
        </div>
        {/* Close button — mobile only */}
        {onClose && (
          <button onClick={onClose}
            className="lg:hidden text-slate-400 hover:text-white transition p-1 rounded">
            <X size={18} />
          </button>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {nav.map(({ href, label, icon: Icon, highlight }) => {
          const active = path === href
          return (
            <Link key={href} href={href} onClick={onClose}
              className={clsx(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all',
                active
                  ? 'bg-primary-500 text-white shadow-sm'
                  : highlight
                    ? 'text-emerald-400 hover:text-white hover:bg-emerald-600/20 border border-emerald-800/40'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
              )}>
              <Icon size={16} />
              {label}
              {highlight && !active && (
                <span className="ml-auto text-[9px] bg-emerald-500 text-white px-1.5 py-0.5 rounded-full font-bold">
                  FAST
                </span>
              )}
            </Link>
          )
        })}
      </nav>

      <div className="px-4 py-3 border-t border-slate-700">
        <p className="text-slate-500 text-xs">v1.0.0 · FastAPI + PostgreSQL</p>
      </div>
    </aside>
  )
}