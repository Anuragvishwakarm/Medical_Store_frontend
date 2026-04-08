'use client'
import { usePathname } from 'next/navigation'
import { Bell, Menu } from 'lucide-react'

const titles: Record<string, string> = {
  '/':          '⚡ POS Counter',
  '/dashboard': 'Dashboard',
  '/medicines': 'Medicines',
  '/suppliers': 'Suppliers',
  '/purchases': 'Purchases',
  '/customers': 'Customers',
  '/orders':    'Orders',
  '/payments':  'Payments',
  '/alerts':    'Alerts',
  '/reports':   'Reports & Analytics',
}

export default function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const path     = usePathname()
  const title    = titles[path] || 'MedStore'

  return (
    <header className="h-14 bg-white border-b border-slate-100 flex items-center justify-between px-4 flex-shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        {/* Hamburger — mobile only */}
        <button
          onClick={onMenuClick}
          className="lg:hidden w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-600 transition flex-shrink-0">
          <Menu size={18} />
        </button>
        <h1 className="text-sm sm:text-base font-semibold text-slate-800 truncate">{title}</h1>
      </div>

      <div className="flex items-center gap-2">
        <button className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-slate-100 text-slate-500 transition">
          <Bell size={16} />
        </button>
        <div className="w-8 h-8 rounded-full bg-primary-500 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
          A
        </div>
      </div>
    </header>
  )
}