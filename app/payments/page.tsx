'use client'
import { useEffect, useState } from 'react'
import { paymentsApi, ordersApi } from '@/lib/api'
import { Modal, FormField, Empty, Spinner } from '@/components/ui'
import { Plus, Search } from 'lucide-react'
import toast from 'react-hot-toast'

const payBadge: Record<string, string> = {
  pending: 'badge-red', partial: 'badge-yellow', paid: 'badge-green',
}

export default function PaymentsPage() {
  const [orders, setOrders] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [selected, setSelected] = useState<any>(null)
  const [orderPayments, setOrderPayments] = useState<any[]>([])
  const [form, setForm] = useState({ amount: 0, mode: 'cash', reference_number: '', notes: '' })
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      const r = await ordersApi.list({ status: 'confirmed', limit: 200 })
      setOrders(r.data)
    } catch {
      // backend down ya error — silently fail, empty list dikhao
      setOrders([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const openPay = async (order: any) => {
    setSelected(order)
    setForm({ amount: Number(order.balance_amount), mode: 'cash', reference_number: '', notes: '' })
    try {
      const r = await paymentsApi.listByOrder(order.id)
      setOrderPayments(r.data)
    } catch {
      setOrderPayments([])
    }
    setOpen(true)
  }

  const save = async () => {
    try {
      await paymentsApi.add({ ...form, order_id: selected.id })
      toast.success('Payment recorded')
      setOpen(false)
      load()
    } catch (e: any) {
      toast.error(e.response?.data?.detail || 'Payment failed')
    }
  }

  const filtered = orders.filter(o =>
    !search ||
    o.order_number.toLowerCase().includes(search.toLowerCase()) ||
    (o.walk_in_name || '').toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="space-y-4">
      <div className="relative max-w-sm">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input className="input pl-9" placeholder="Search order number or name…"
          value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <div className="card overflow-hidden">
        {loading ? <Spinner /> : filtered.length === 0 ? (
          <Empty message="No confirmed orders found" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr>
                  <th>Order #</th><th>Customer</th><th>Date</th>
                  <th>Total</th><th>Paid</th><th>Balance</th>
                  <th>Status</th><th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((o: any) => (
                  <tr key={o.id}>
                    <td className="font-mono text-xs">{o.order_number}</td>
                    <td>{o.walk_in_name || (o.customer_id ? `Customer #${o.customer_id}` : 'Walk-in')}</td>
                    <td>{o.confirmed_at?.slice(0, 10) || o.created_at?.slice(0, 10)}</td>
                    <td className="font-semibold">₹{Number(o.total_amount).toLocaleString('en-IN')}</td>
                    <td className="text-emerald-600 font-medium">₹{Number(o.paid_amount).toLocaleString('en-IN')}</td>
                    <td className={Number(o.balance_amount) > 0 ? 'text-red-600 font-semibold' : 'text-slate-400'}>
                      ₹{Number(o.balance_amount).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <span className={`badge ${payBadge[o.payment_status] || 'badge-gray'}`}>
                        {o.payment_status}
                      </span>
                    </td>
                    <td>
                      {o.payment_status !== 'paid' && (
                        <button onClick={() => openPay(o)} className="btn-primary btn-sm">
                          <Plus size={12} /> Pay
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add Payment Modal */}
      <Modal open={open} onClose={() => setOpen(false)} title="Record Payment" width="max-w-lg">
        {selected && (
          <div className="space-y-4">
            {/* Order summary */}
            <div className="bg-slate-50 rounded-xl p-4 grid grid-cols-3 gap-3 text-sm">
              <div>
                <p className="text-xs text-slate-500">Order</p>
                <p className="font-mono font-semibold text-slate-700 text-xs">{selected.order_number}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total</p>
                <p className="font-semibold text-slate-700">₹{Number(selected.total_amount).toLocaleString('en-IN')}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Balance Due</p>
                <p className="font-semibold text-red-600">₹{Number(selected.balance_amount).toLocaleString('en-IN')}</p>
              </div>
            </div>

            {/* Previous payments */}
            {orderPayments.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase mb-2">Previous Payments</p>
                <div className="space-y-1">
                  {orderPayments.map((p: any) => (
                    <div key={p.id} className="flex items-center justify-between text-sm bg-emerald-50 px-3 py-2 rounded-lg">
                      <span className="text-slate-600">
                        {p.mode.toUpperCase()} {p.reference_number ? `· ${p.reference_number}` : ''}
                      </span>
                      <span className="font-semibold text-emerald-700">
                        ₹{Number(p.amount).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <FormField label="Amount (₹)">
              <input className="input text-lg font-semibold" type="number" step="0.01"
                value={form.amount}
                onChange={e => setForm(p => ({ ...p, amount: Number(e.target.value) }))} />
            </FormField>

            <FormField label="Payment Mode">
              <div className="flex gap-2 flex-wrap">
                {['cash', 'upi', 'card', 'neft', 'cheque'].map(m => (
                  <button key={m} onClick={() => setForm(p => ({ ...p, mode: m }))}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
                      form.mode === m
                        ? 'bg-primary-500 text-white border-primary-500'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}>
                    {m.toUpperCase()}
                  </button>
                ))}
              </div>
            </FormField>

            {form.mode !== 'cash' && (
              <FormField label="Reference / Transaction ID">
                <input className="input" value={form.reference_number}
                  onChange={e => setForm(p => ({ ...p, reference_number: e.target.value }))} />
              </FormField>
            )}

            <FormField label="Notes (optional)">
              <input className="input" value={form.notes}
                onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </FormField>

            <div className="flex justify-end gap-3 pt-2">
              <button onClick={() => setOpen(false)} className="btn-outline">Cancel</button>
              <button onClick={save} className="btn-success">
                <Plus size={14} /> Record ₹{Number(form.amount).toLocaleString('en-IN')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}