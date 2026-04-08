'use client'
import { useEffect, useState } from 'react'
import { ordersApi, medicinesApi, customersApi, invoiceUrl } from '@/lib/api'
import { Modal, FormField, Empty, Spinner } from '@/components/ui'
import { Plus, Trash2, CheckCircle, XCircle, FileText, Search } from 'lucide-react'
import toast from 'react-hot-toast'

const statusBadge: Record<string, string> = {
  draft: 'badge-yellow', confirmed: 'badge-green', cancelled: 'badge-gray',
}
const payBadge: Record<string, string> = {
  pending: 'badge-red', partial: 'badge-yellow', paid: 'badge-green',
}

export default function OrdersPage() {
  const [orders,      setOrders]      = useState<any[]>([])
  const [loading,     setLoading]     = useState(true)
  const [open,        setOpen]        = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [selected,    setSelected]    = useState<any>(null)
  const [medicines,   setMedicines]   = useState<any[]>([])
  const [customers,   setCustomers]   = useState<any[]>([])
  const [statusFilter,setStatusFilter]= useState('')
  const [form, setForm] = useState({
    customer_id: '', walk_in_name: '', walk_in_phone: '',
    prescription_number: '', doctor_name: '', discount_percent: 0, notes: '',
  })
  const [lineItems, setLineItems] = useState([{ medicine_id: '', quantity_units: 1, discount_percent: 0 }])
  const [confirmData, setConfirmData] = useState({ initial_payment: 0, payment_mode: 'cash', payment_reference: '' })

  const load = async () => {
    setLoading(true)
    try {
      const r = await ordersApi.list({ status: statusFilter || undefined })
      setOrders(r.data)
    } catch { setOrders([]) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [statusFilter])
  useEffect(() => {
    medicinesApi.list({ limit: 500 }).then(r => setMedicines(r.data)).catch(() => {})
    customersApi.list({ limit: 500 }).then(r => setCustomers(r.data)).catch(() => {})
  }, [])

  const save = async () => {
    try {
      await ordersApi.create({
        ...form,
        customer_id: form.customer_id ? Number(form.customer_id) : null,
        items: lineItems.map(i => ({ ...i, medicine_id: Number(i.medicine_id) })),
      })
      toast.success('Draft order created')
      setOpen(false); load()
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Error') }
  }

  const confirm = async () => {
    try {
      await ordersApi.confirm(selected.id, confirmData)
      toast.success('Order confirmed!')
      setConfirmOpen(false); load()
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Error') }
  }

  const cancel = async (id: number) => {
    if (!window.confirm('Cancel this order?')) return
    try { await ordersApi.cancel(id); toast.success('Cancelled'); load() }
    catch (e: any) { toast.error(e.response?.data?.detail || 'Error') }
  }

  const addLine = () => setLineItems(p => [...p, { medicine_id: '', quantity_units: 1, discount_percent: 0 }])
  const removeLine = (i: number) => setLineItems(p => p.filter((_, idx) => idx !== i))
  const updateLine = (i: number, k: string, v: any) =>
    setLineItems(p => p.map((item, idx) => idx === i ? { ...item, [k]: v } : item))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select className="input w-36" value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="draft">Draft</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <div className="flex-1" />
        <button onClick={() => setOpen(true)} className="btn-primary whitespace-nowrap">
          <Plus size={14} /> New Order
        </button>
      </div>

      <div className="card overflow-hidden">
        {loading ? <Spinner /> : orders.length === 0 ? <Empty message="No orders yet" /> : (
          <>
            {/* Desktop table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="table-auto w-full">
                <thead>
                  <tr><th>Order #</th><th>Customer</th><th>Date</th><th>Total</th><th>Paid</th><th>Balance</th><th>Status</th><th>Payment</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {orders.map((o: any) => (
                    <tr key={o.id}>
                      <td className="font-mono text-xs">{o.order_number}</td>
                      <td>{o.walk_in_name || customers.find(c => c.id === o.customer_id)?.name || 'Walk-in'}</td>
                      <td className="text-xs">{o.created_at?.slice(0, 10)}</td>
                      <td className="font-semibold">₹{Number(o.total_amount).toLocaleString('en-IN')}</td>
                      <td className="text-emerald-600">₹{Number(o.paid_amount).toLocaleString('en-IN')}</td>
                      <td className={Number(o.balance_amount) > 0 ? 'text-red-600 font-medium' : ''}>₹{Number(o.balance_amount).toLocaleString('en-IN')}</td>
                      <td><span className={`badge ${statusBadge[o.status]}`}>{o.status}</span></td>
                      <td><span className={`badge ${payBadge[o.payment_status]}`}>{o.payment_status}</span></td>
                      <td>
                        <div className="flex items-center gap-1">
                          {o.status === 'draft' && (
                            <>
                              <button onClick={() => { setSelected(o); setConfirmOpen(true) }} className="btn-success btn-sm"><CheckCircle size={12} /></button>
                              <button onClick={() => cancel(o.id)} className="btn-danger btn-sm"><XCircle size={12} /></button>
                            </>
                          )}
                          {o.status === 'confirmed' && (
                            <a href={invoiceUrl(o.id)} target="_blank" rel="noreferrer" className="btn-outline btn-sm"><FileText size={12} /></a>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="lg:hidden divide-y divide-slate-100">
              {orders.map((o: any) => (
                <div key={o.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-slate-400">{o.order_number}</p>
                      <p className="font-semibold text-slate-800 mt-0.5">
                        {o.walk_in_name || customers.find(c => c.id === o.customer_id)?.name || 'Walk-in'}
                      </p>
                      <p className="text-xs text-slate-400">{o.created_at?.slice(0, 10)}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-primary-600">₹{Number(o.total_amount).toLocaleString('en-IN')}</p>
                      <div className="flex gap-1 mt-1 justify-end flex-wrap">
                        <span className={`badge ${statusBadge[o.status]}`}>{o.status}</span>
                        <span className={`badge ${payBadge[o.payment_status]}`}>{o.payment_status}</span>
                      </div>
                    </div>
                  </div>

                  {Number(o.balance_amount) > 0 && (
                    <div className="flex justify-between text-xs bg-red-50 rounded-lg px-3 py-2">
                      <span className="text-slate-500">Balance Due</span>
                      <span className="text-red-600 font-bold">₹{Number(o.balance_amount).toLocaleString('en-IN')}</span>
                    </div>
                  )}

                  <div className="flex gap-2">
                    {o.status === 'draft' && (
                      <>
                        <button onClick={() => { setSelected(o); setConfirmOpen(true) }}
                          className="flex-1 btn-success btn-sm justify-center"><CheckCircle size={12} /> Confirm</button>
                        <button onClick={() => cancel(o.id)}
                          className="btn-danger btn-sm"><XCircle size={12} /></button>
                      </>
                    )}
                    {o.status === 'confirmed' && (
                      <a href={invoiceUrl(o.id)} target="_blank" rel="noreferrer"
                        className="flex-1 btn-outline btn-sm justify-center"><FileText size={12} /> Invoice</a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Create Order Modal */}
      <Modal open={open} onClose={() => setOpen(false)} title="New Order (Draft)" width="max-w-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
          <FormField label="Customer (optional)">
            <select className="input" value={form.customer_id} onChange={e => setForm(p => ({ ...p, customer_id: e.target.value }))}>
              <option value="">Walk-in</option>
              {customers.map(c => <option key={c.id} value={c.id}>{c.name} — {c.phone}</option>)}
            </select>
          </FormField>
          <FormField label="Walk-in Name"><input className="input" value={form.walk_in_name} onChange={e => setForm(p => ({ ...p, walk_in_name: e.target.value }))} /></FormField>
          <FormField label="Walk-in Phone"><input className="input" value={form.walk_in_phone} onChange={e => setForm(p => ({ ...p, walk_in_phone: e.target.value }))} /></FormField>
          <FormField label="Doctor Name"><input className="input" value={form.doctor_name} onChange={e => setForm(p => ({ ...p, doctor_name: e.target.value }))} /></FormField>
          <FormField label="Prescription #"><input className="input" value={form.prescription_number} onChange={e => setForm(p => ({ ...p, prescription_number: e.target.value }))} /></FormField>
          <FormField label="Order Discount %"><input className="input" type="number" value={form.discount_percent} onChange={e => setForm(p => ({ ...p, discount_percent: Number(e.target.value) }))} /></FormField>
        </div>
        <div className="border border-slate-200 rounded-xl overflow-hidden mb-4">
          <div className="bg-slate-50 px-4 py-2 flex items-center justify-between border-b border-slate-200">
            <p className="text-xs font-semibold text-slate-600 uppercase">Medicines</p>
            <button onClick={addLine} className="btn-outline btn-sm"><Plus size={12} /> Add</button>
          </div>
          {lineItems.map((item, i) => (
            <div key={i} className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 flex-wrap">
              <select className="input flex-1 min-w-32 text-sm" value={item.medicine_id} onChange={e => updateLine(i, 'medicine_id', e.target.value)}>
                <option value="">Select medicine</option>
                {medicines.map(m => <option key={m.id} value={m.id}>{m.name} ({m.total_available_units})</option>)}
              </select>
              <input className="input w-20 text-sm" type="number" min={1} value={item.quantity_units} placeholder="Qty" onChange={e => updateLine(i, 'quantity_units', Number(e.target.value))} />
              <input className="input w-16 text-sm" type="number" value={item.discount_percent} placeholder="Disc%" onChange={e => updateLine(i, 'discount_percent', Number(e.target.value))} />
              <button onClick={() => removeLine(i)} className="text-red-400 hover:text-red-600"><Trash2 size={14} /></button>
            </div>
          ))}
        </div>
        <div className="flex justify-end gap-3">
          <button onClick={() => setOpen(false)} className="btn-outline">Cancel</button>
          <button onClick={save} className="btn-primary">Create Draft</button>
        </div>
      </Modal>

      {/* Confirm Modal */}
      <Modal open={confirmOpen} onClose={() => setConfirmOpen(false)} title="Confirm Order">
        {selected && (
          <div className="space-y-4">
            <div className="bg-slate-50 rounded-xl p-4 text-sm space-y-1">
              <div className="flex justify-between"><span className="text-slate-500">Order</span><span className="font-mono text-xs">{selected.order_number}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Total</span><span className="font-bold">₹{Number(selected.total_amount).toLocaleString('en-IN')}</span></div>
            </div>
            <FormField label="Initial Payment (₹)">
              <input className="input" type="number" value={confirmData.initial_payment} onChange={e => setConfirmData(p => ({ ...p, initial_payment: Number(e.target.value) }))} />
            </FormField>
            <FormField label="Payment Mode">
              <select className="input" value={confirmData.payment_mode} onChange={e => setConfirmData(p => ({ ...p, payment_mode: e.target.value }))}>
                {['cash','upi','card','neft','cheque'].map(m => <option key={m} value={m}>{m.toUpperCase()}</option>)}
              </select>
            </FormField>
            <div className="flex justify-end gap-3">
              <button onClick={() => setConfirmOpen(false)} className="btn-outline">Cancel</button>
              <button onClick={confirm} className="btn-success">Confirm & Deduct Stock</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}