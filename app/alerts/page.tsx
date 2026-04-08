'use client'
import { useEffect, useState } from 'react'
import { alertsApi } from '@/lib/api'
import { Spinner } from '@/components/ui'
import { AlertTriangle, Package, XOctagon, RefreshCw } from 'lucide-react'

export default function AlertsPage() {
  const [expiring, setExpiring] = useState<any[]>([])
  const [lowStock, setLowStock] = useState<any[]>([])
  const [expired, setExpired] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [days, setDays] = useState(30)

  const load = async () => {
    setLoading(true)
    try {
      const [e, l, ex] = await Promise.all([
        alertsApi.expiry(days),
        alertsApi.lowStock(),
        alertsApi.expired(),
      ])
      setExpiring(e.data)
      setLowStock(l.data)
      setExpired(ex.data)
    } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [days])

  if (loading) return <Spinner />

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="card p-4 border-l-4 border-l-amber-400">
          <div className="flex items-center gap-3">
            <AlertTriangle size={20} className="text-amber-500 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold text-slate-800">{expiring.length}</p>
              <p className="text-sm text-slate-500">Expiring within {days} days</p>
            </div>
          </div>
        </div>
        <div className="card p-4 border-l-4 border-l-blue-400">
          <div className="flex items-center gap-3">
            <Package size={20} className="text-blue-500 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold text-slate-800">{lowStock.length}</p>
              <p className="text-sm text-slate-500">Low Stock Medicines</p>
            </div>
          </div>
        </div>
        <div className="card p-4 border-l-4 border-l-red-400">
          <div className="flex items-center gap-3">
            <XOctagon size={20} className="text-red-500 flex-shrink-0" />
            <div>
              <p className="text-2xl font-bold text-slate-800">{expired.length}</p>
              <p className="text-sm text-slate-500">Expired Batches with Stock</p>
            </div>
          </div>
        </div>
      </div>

      {/* Expiry Alerts */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-700 flex items-center gap-2">
            <AlertTriangle size={16} className="text-amber-500" /> Expiry Alerts
          </h2>
          <div className="flex items-center gap-2">
            <label className="text-sm text-slate-500">Days:</label>
            <select className="input py-1 text-sm w-24" value={days} onChange={e => setDays(Number(e.target.value))}>
              {[7, 15, 30, 60, 90].map(d => <option key={d} value={d}>{d} days</option>)}
            </select>
            <button onClick={load} className="btn-outline btn-sm"><RefreshCw size={12} /></button>
          </div>
        </div>
        {expiring.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">No batches expiring within {days} days ✓</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr><th>Medicine</th><th>Batch #</th><th>Expiry Date</th><th>Days Left</th><th>Units Available</th><th>Urgency</th></tr>
              </thead>
              <tbody>
                {expiring.map((e: any) => (
                  <tr key={e.batch_id}>
                    <td className="font-medium text-slate-800">{e.medicine_name}</td>
                    <td className="font-mono text-xs">{e.batch_number}</td>
                    <td>{e.expiry_date}</td>
                    <td>
                      <span className={`font-semibold ${e.days_to_expiry <= 7 ? 'text-red-600' : 'text-amber-600'}`}>
                        {e.days_to_expiry} days
                      </span>
                    </td>
                    <td>{e.available_units}</td>
                    <td>
                      <span className={`badge ${e.urgency === 'critical' ? 'badge-red' : 'badge-yellow'}`}>
                        {e.urgency}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Low Stock */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-700 flex items-center gap-2">
            <Package size={16} className="text-blue-500" /> Low Stock Medicines
          </h2>
        </div>
        {lowStock.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">All medicines have sufficient stock ✓</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr><th>Medicine</th><th>Category</th><th>Available Units</th><th>Minimum Required</th><th>Shortage</th></tr>
              </thead>
              <tbody>
                {lowStock.map((m: any) => (
                  <tr key={m.medicine_id}>
                    <td className="font-medium text-slate-800">{m.medicine_name}</td>
                    <td>{m.category || '—'}</td>
                    <td className="text-red-600 font-semibold">{m.available_units}</td>
                    <td>{m.min_stock_units}</td>
                    <td>
                      <span className="badge badge-red">-{m.shortage} units</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Expired Stock */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-700 flex items-center gap-2">
            <XOctagon size={16} className="text-red-500" /> Expired Batches with Remaining Stock
          </h2>
        </div>
        {expired.length === 0 ? (
          <div className="py-10 text-center text-slate-400 text-sm">No expired stock found ✓</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr><th>Medicine</th><th>Batch #</th><th>Expired On</th><th>Units Remaining</th></tr>
              </thead>
              <tbody>
                {expired.map((e: any) => (
                  <tr key={e.batch_id}>
                    <td className="font-medium text-slate-800">{e.medicine_name}</td>
                    <td className="font-mono text-xs">{e.batch_number}</td>
                    <td className="text-red-600">{e.expiry_date}</td>
                    <td>
                      <span className="badge badge-red">{e.available_units} units</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
