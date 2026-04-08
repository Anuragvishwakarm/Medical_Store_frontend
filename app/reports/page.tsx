'use client'
import { useEffect, useState } from 'react'
import { reportsApi } from '@/lib/api'
import { Spinner } from '@/components/ui'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  CartesianGrid, LineChart, Line, Legend,
} from 'recharts'
import { TrendingUp, Award } from 'lucide-react'

const fmt = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n)

export default function ReportsPage() {
  const today = new Date().toISOString().slice(0, 10)
  const monthStart = today.slice(0, 8) + '01'

  const [from, setFrom] = useState(monthStart)
  const [to, setTo]     = useState(today)
  const [sales, setSales] = useState<any[]>([])
  const [top, setTop]     = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const [s, t] = await Promise.all([
        reportsApi.salesSummary({ from_date: from, to_date: to }),
        reportsApi.topMedicines({ from_date: from, to_date: to, limit: 10 }),
      ])
      setSales(s.data.reverse())
      setTop(t.data)
    } catch (e: any) {
      setError('Backend se data nahi mila. Server chal raha hai?')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const totalSales     = sales.reduce((s, r) => s + r.total_sales,     0)
  const totalCollected = sales.reduce((s, r) => s + r.total_collected, 0)
  const totalPending   = sales.reduce((s, r) => s + r.total_pending,   0)
  const totalOrders    = sales.reduce((s, r) => s + r.order_count,     0)

  return (
    <div className="space-y-6">
      {/* Date filter */}
      <div className="card p-4 flex items-center gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-500 font-medium">From</label>
          <input className="input w-40" type="date" value={from} onChange={e => setFrom(e.target.value)} />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm text-slate-500 font-medium">To</label>
          <input className="input w-40" type="date" value={to} onChange={e => setTo(e.target.value)} />
        </div>
        <button onClick={load} className="btn-primary">Generate Report</button>
      </div>

      {/* Error banner */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
          ⚠️ {error}
        </div>
      )}

      {loading ? <Spinner /> : (
        <>
          {/* Summary row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Sales',  value: fmt(totalSales),     color: 'text-primary-600', bg: 'bg-primary-50' },
              { label: 'Collected',    value: fmt(totalCollected), color: 'text-emerald-600', bg: 'bg-emerald-50' },
              { label: 'Pending',      value: fmt(totalPending),   color: 'text-amber-600',   bg: 'bg-amber-50'   },
              { label: 'Total Orders', value: totalOrders,         color: 'text-slate-700',   bg: 'bg-slate-50'   },
            ].map(({ label, value, color, bg }) => (
              <div key={label} className={`card p-5 ${bg}`}>
                <p className="text-xs font-medium text-slate-500 uppercase tracking-wide">{label}</p>
                <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
              </div>
            ))}
          </div>

          {/* Sales Chart */}
          <div className="card p-5">
            <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
              <TrendingUp size={16} className="text-primary-500" /> Daily Sales Breakdown
            </h2>
            {sales.length === 0 ? (
              <div className="h-48 flex items-center justify-center text-slate-300 text-sm">
                No data for selected range
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={sales}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickFormatter={d => d.slice(5)} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                  <Tooltip formatter={(v: any) => fmt(v)} />
                  <Legend />
                  <Line type="monotone" dataKey="total_sales"     name="Sales"     stroke="#0694a2" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="total_collected" name="Collected" stroke="#10b981" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="total_pending"   name="Pending"   stroke="#f59e0b" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Top Medicines Chart */}
            <div className="card p-5">
              <h2 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
                <Award size={16} className="text-primary-500" /> Top Medicines by Revenue
              </h2>
              {top.length === 0 ? (
                <div className="h-48 flex items-center justify-center text-slate-300 text-sm">No data</div>
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={top} layout="vertical" barSize={14}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`} />
                    <YAxis type="category" dataKey="medicine_name" tick={{ fontSize: 10 }} width={110} />
                    <Tooltip formatter={(v: any) => fmt(v)} />
                    <Bar dataKey="revenue" fill="#0694a2" radius={[0, 4, 4, 0]} name="Revenue" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>

            {/* Day-wise table */}
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="font-semibold text-slate-700 text-sm">Day-wise Summary</h2>
              </div>
              <div className="overflow-y-auto max-h-64">
                <table className="table-auto w-full">
                  <thead>
                    <tr><th>Date</th><th>Orders</th><th>Sales</th><th>Collected</th><th>Pending</th></tr>
                  </thead>
                  <tbody>
                    {[...sales].reverse().map((r: any) => (
                      <tr key={r.date}>
                        <td className="font-medium">{r.date}</td>
                        <td>{r.order_count}</td>
                        <td className="font-semibold">₹{Number(r.total_sales).toLocaleString('en-IN')}</td>
                        <td className="text-emerald-600">₹{Number(r.total_collected).toLocaleString('en-IN')}</td>
                        <td className={Number(r.total_pending) > 0 ? 'text-amber-600' : ''}>
                          ₹{Number(r.total_pending).toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Top Medicines Table */}
          {top.length > 0 && (
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100">
                <h2 className="font-semibold text-slate-700 text-sm">Top Medicines Detail</h2>
              </div>
              <div className="overflow-x-auto">
                <table className="table-auto w-full">
                  <thead>
                    <tr><th>#</th><th>Medicine</th><th>Units Sold</th><th>Revenue</th></tr>
                  </thead>
                  <tbody>
                    {top.map((m: any, i: number) => (
                      <tr key={i}>
                        <td>
                          <span className="w-6 h-6 rounded-full bg-primary-100 text-primary-600 text-xs flex items-center justify-center font-semibold">
                            {i + 1}
                          </span>
                        </td>
                        <td className="font-medium">{m.medicine_name}</td>
                        <td>{m.units_sold.toLocaleString('en-IN')}</td>
                        <td className="font-semibold text-primary-600">{fmt(m.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}