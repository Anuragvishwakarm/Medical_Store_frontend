'use client'
import { useEffect, useState } from 'react'
import { purchasesApi, suppliersApi, medicinesApi } from '@/lib/api'
import { Modal, FormField, Empty, Spinner } from '@/components/ui'
import { Plus, Trash2, Eye } from 'lucide-react'
import toast from 'react-hot-toast'

const ITEM_INIT = {
  medicine_id: '',
  batch_number: '',
  expiry_date: '',
  manufacture_date: '',
  quantity_strips: 1,
  purchase_price_per_strip: 0,
  mrp_per_strip: 0,
  sale_price_per_strip: 0,
  gst_rate: 12,
}

export default function PurchasesPage() {
  const [items, setItems]       = useState<any[]>([])
  const [loading, setLoading]   = useState(true)
  const [open, setOpen]         = useState(false)
  const [detail, setDetail]     = useState<any>(null)
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [medicines, setMedicines] = useState<any[]>([])
  const [saving, setSaving]     = useState(false)

  const [form, setForm] = useState({
    invoice_number: '',
    supplier_id: '',
    purchase_date: '',
    discount_amount: 0,
    notes: '',
  })
  const [lineItems, setLineItems] = useState([{ ...ITEM_INIT }])

  const load = async () => {
    setLoading(true)
    try {
      const r = await purchasesApi.list()
      setItems(r.data)
    } catch {
      setItems([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
    suppliersApi.list().then(r => setSuppliers(r.data)).catch(() => {})
    medicinesApi.list().then(r => setMedicines(r.data)).catch(() => {})
  }, [])

  const addLine   = () => setLineItems(p => [...p, { ...ITEM_INIT }])
  const removeLine = (i: number) => setLineItems(p => p.filter((_, idx) => idx !== i))
  const updateLine = (i: number, k: string, v: any) =>
    setLineItems(p => p.map((item, idx) => idx === i ? { ...item, [k]: v } : item))

  // ── Error → readable string ─────────────────────────────────
  const parseError = (e: any): string => {
    const detail = e?.response?.data?.detail
    if (!detail) return 'Something went wrong'
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) {
      // Pydantic validation errors array
      return detail
        .map((d: any) => {
          const field = Array.isArray(d.loc) ? d.loc.join(' → ') : String(d.loc)
          return `${field}: ${d.msg}`
        })
        .join('\n')
    }
    return JSON.stringify(detail)
  }

  const save = async () => {
    // Basic validation
    if (!form.invoice_number.trim()) { toast.error('Invoice number required'); return }
    if (!form.supplier_id)           { toast.error('Select a supplier');        return }
    if (!form.purchase_date)         { toast.error('Purchase date required');   return }

    const hasEmpty = lineItems.some(i => !i.medicine_id || !i.batch_number || !i.expiry_date)
    if (hasEmpty) { toast.error('Fill all item fields (medicine, batch, expiry)'); return }

    setSaving(true)
    try {
      await purchasesApi.create({
        ...form,
        supplier_id:     Number(form.supplier_id),
        discount_amount: Number(form.discount_amount),
        items: lineItems.map(i => ({
          medicine_id:               Number(i.medicine_id),
          batch_number:              i.batch_number,
          expiry_date:               i.expiry_date,
          manufacture_date:          i.manufacture_date || null,
          quantity_strips:           Number(i.quantity_strips),
          purchase_price_per_strip:  Number(i.purchase_price_per_strip),
          mrp_per_strip:             Number(i.mrp_per_strip),
          sale_price_per_strip:      Number(i.sale_price_per_strip),
          gst_rate:                  Number(i.gst_rate),
        })),
      })
      toast.success('✅ Purchase saved! Stock updated.')
      setOpen(false)
      setLineItems([{ ...ITEM_INIT }])
      setForm({ invoice_number: '', supplier_id: '', purchase_date: '', discount_amount: 0, notes: '' })
      load()
    } catch (e: any) {
      const msg = parseError(e)
      toast.error(msg, { duration: 5000 })
    } finally {
      setSaving(false)
    }
  }

  const medName = (id: any) => medicines.find(m => m.id === Number(id))?.name || `#${id}`
  const supName = (id: any) => suppliers.find(s => s.id === id)?.name || `#${id}`

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button onClick={() => setOpen(true)} className="btn-primary">
          <Plus size={14} /> New Purchase
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : items.length === 0 ? (
          <Empty message="No purchases yet — click New Purchase to add stock" />
        ) : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr>
                  <th>Invoice #</th><th>Date</th><th>Supplier</th>
                  <th>Items</th><th>GST</th><th>Total</th><th>Status</th><th></th>
                </tr>
              </thead>
              <tbody>
                {items.map((p: any) => (
                  <tr key={p.id}>
                    <td className="font-mono text-xs font-semibold text-primary-600">{p.invoice_number}</td>
                    <td>{p.purchase_date}</td>
                    <td>{supName(p.supplier_id)}</td>
                    <td>{p.items?.length ?? 0} items</td>
                    <td>₹{Number(p.gst_amount).toLocaleString('en-IN')}</td>
                    <td className="font-semibold">₹{Number(p.total_amount).toLocaleString('en-IN')}</td>
                    <td><span className="badge badge-green">{p.status}</span></td>
                    <td>
                      <button onClick={() => setDetail(p)} className="btn-outline btn-sm">
                        <Eye size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── New Purchase Modal ─────────────────────────────────── */}
      <Modal open={open} onClose={() => setOpen(false)} title="New Purchase Entry" width="max-w-5xl">
        {/* Header fields */}
        <div className="grid grid-cols-3 gap-4 mb-5">
          <FormField label="Invoice Number *">
            <input className="input" placeholder="INV-2024-0001"
              value={form.invoice_number}
              onChange={e => setForm(p => ({ ...p, invoice_number: e.target.value }))} />
          </FormField>
          <FormField label="Supplier *">
            <select className="input" value={form.supplier_id}
              onChange={e => setForm(p => ({ ...p, supplier_id: e.target.value }))}>
              <option value="">— Select supplier —</option>
              {suppliers.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </FormField>
          <FormField label="Purchase Date *">
            <input className="input" type="date" value={form.purchase_date}
              onChange={e => setForm(p => ({ ...p, purchase_date: e.target.value }))} />
          </FormField>
        </div>

        {/* Line Items */}
        <div className="border border-slate-200 rounded-xl overflow-hidden mb-5">
          <div className="bg-slate-50 px-4 py-2.5 flex items-center justify-between border-b border-slate-200">
            <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
              Medicine Items
            </p>
            <button onClick={addLine} className="btn-outline btn-sm">
              <Plus size={12} /> Add Row
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  {['Medicine *', 'Batch No *', 'Expiry Date *', 'Strips', 'Buy Price', 'MRP', 'Sale Price', 'GST%', ''].map(h => (
                    <th key={h} className="px-3 py-2 text-left text-slate-500 font-semibold whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lineItems.map((item, i) => (
                  <tr key={i} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-1.5">
                      <select className="input text-xs py-1 min-w-40"
                        value={item.medicine_id}
                        onChange={e => updateLine(i, 'medicine_id', e.target.value)}>
                        <option value="">Select medicine</option>
                        {medicines.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </td>
                    <td className="p-1.5">
                      <input className="input text-xs py-1 w-28" placeholder="SUN2024001"
                        value={item.batch_number}
                        onChange={e => updateLine(i, 'batch_number', e.target.value)} />
                    </td>
                    <td className="p-1.5">
                      <input className="input text-xs py-1 w-32" type="date"
                        value={item.expiry_date}
                        onChange={e => updateLine(i, 'expiry_date', e.target.value)} />
                    </td>
                    {[
                      ['quantity_strips',          'w-16', '50'],
                      ['purchase_price_per_strip', 'w-20', '8.00'],
                      ['mrp_per_strip',            'w-20', '12.00'],
                      ['sale_price_per_strip',     'w-20', '11.00'],
                      ['gst_rate',                 'w-14', '12'],
                    ].map(([k, w, ph]) => (
                      <td key={k} className="p-1.5">
                        <input className={`input text-xs py-1 ${w}`} type="number"
                          placeholder={ph}
                          value={(item as any)[k]}
                          onChange={e => updateLine(i, k, e.target.value)} />
                      </td>
                    ))}
                    <td className="p-1.5">
                      {lineItems.length > 1 && (
                        <button onClick={() => removeLine(i)}
                          className="text-red-400 hover:text-red-600 p-1 transition">
                          <Trash2 size={13} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between">
          <FormField label="Discount Amount (₹)">
            <input className="input w-36" type="number" value={form.discount_amount}
              onChange={e => setForm(p => ({ ...p, discount_amount: Number(e.target.value) }))} />
          </FormField>
          <div className="flex gap-3">
            <button onClick={() => setOpen(false)} className="btn-outline">Cancel</button>
            <button onClick={save} disabled={saving} className="btn-primary">
              {saving ? 'Saving…' : '✅ Save Purchase'}
            </button>
          </div>
        </div>
      </Modal>

      {/* ── Detail Modal ──────────────────────────────────────── */}
      <Modal open={!!detail} onClose={() => setDetail(null)}
        title={`Purchase: ${detail?.invoice_number}`} width="max-w-2xl">
        {detail && (
          <div>
            <div className="grid grid-cols-3 gap-4 mb-5 text-sm bg-slate-50 rounded-xl p-4">
              <div><span className="text-slate-500 text-xs">Date</span><p className="font-medium">{detail.purchase_date}</p></div>
              <div><span className="text-slate-500 text-xs">Subtotal</span><p className="font-medium">₹{Number(detail.subtotal).toLocaleString('en-IN')}</p></div>
              <div><span className="text-slate-500 text-xs">Total</span><p className="font-bold text-primary-600">₹{Number(detail.total_amount).toLocaleString('en-IN')}</p></div>
            </div>
            <table className="table-auto w-full">
              <thead>
                <tr><th>Medicine</th><th>Batch ID</th><th>Strips</th><th>Buy/Strip</th><th>MRP/Strip</th><th>Total</th></tr>
              </thead>
              <tbody>
                {detail.items?.map((it: any) => (
                  <tr key={it.id}>
                    <td className="font-medium">{medName(it.medicine_id)}</td>
                    <td className="font-mono text-xs text-slate-500">#{it.batch_id}</td>
                    <td>{it.quantity_strips}</td>
                    <td>₹{it.purchase_price_per_strip}</td>
                    <td>₹{it.mrp_per_strip}</td>
                    <td className="font-semibold">₹{Number(it.line_total).toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  )
}