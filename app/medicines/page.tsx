'use client'
import { useEffect, useState } from 'react'
import { medicinesApi } from '@/lib/api'
import { Modal, FormField, Empty, Spinner } from '@/components/ui'
import { Plus, Search, Pencil, Package, Filter } from 'lucide-react'
import toast from 'react-hot-toast'

const INIT = {
  name: '', generic_name: '', manufacturer: '', category: '',
  hsn_code: '', gst_rate: 12, units_per_strip: 10, unit_label: 'Tablet',
  min_stock_units: 0, description: '',
}
const CATEGORIES = ['Tablet','Capsule','Syrup','Injection','Ointment','Drops','Powder','Other']

export default function MedicinesPage() {
  const [items,   setItems]   = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open,    setOpen]    = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form,    setForm]    = useState(INIT)
  const [search,  setSearch]  = useState('')
  const [lowStock,setLowStock]= useState(false)

  const load = async () => {
    setLoading(true)
    try {
      const r = await medicinesApi.list({ search: search || undefined, low_stock: lowStock })
      setItems(r.data)
    } catch { setItems([]) } finally { setLoading(false) }
  }

  useEffect(() => { load() }, [search, lowStock])

  const openAdd  = () => { setEditing(null); setForm(INIT); setOpen(true) }
  const openEdit = (m: any) => { setEditing(m); setForm({ ...m }); setOpen(true) }

  const save = async () => {
    try {
      editing ? await medicinesApi.update(editing.id, form) : await medicinesApi.create(form)
      toast.success(editing ? 'Updated' : 'Medicine added')
      setOpen(false); load()
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Error') }
  }

  const f = (k: string) => (e: any) => setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-0">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9 w-full" placeholder="Search medicines…"
            value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <label className="flex items-center gap-1.5 text-xs text-slate-600 cursor-pointer whitespace-nowrap bg-white border border-slate-200 rounded-lg px-3 py-2">
          <input type="checkbox" checked={lowStock} onChange={e => setLowStock(e.target.checked)} className="rounded" />
          Low stock
        </label>
        <button onClick={openAdd} className="btn-primary whitespace-nowrap">
          <Plus size={14} /> Add
        </button>
      </div>

      {/* ── Desktop Table / Mobile Cards ── */}
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : items.length === 0 ? <Empty /> : (
          <>
            {/* Desktop table — hidden on mobile */}
            <div className="hidden md:block overflow-x-auto">
              <table className="table-auto w-full">
                <thead>
                  <tr><th>Name</th><th>Generic</th><th>Category</th><th>GST%</th><th>Units/Strip</th><th>Stock</th><th>Expiry</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {items.map((m: any) => (
                    <tr key={m.id}>
                      <td className="font-medium text-slate-800">{m.name}</td>
                      <td className="text-slate-500 text-xs">{m.generic_name || '—'}</td>
                      <td>{m.category || '—'}</td>
                      <td>{m.gst_rate}%</td>
                      <td>{m.units_per_strip} {m.unit_label}</td>
                      <td><span className={`font-semibold ${m.total_available_units <= m.min_stock_units ? 'text-red-600' : 'text-emerald-600'}`}>{m.total_available_units}</span></td>
                      <td className="text-xs">{m.nearest_expiry_date || '—'}</td>
                      <td><span className={`badge ${m.is_active ? 'badge-green' : 'badge-gray'}`}>{m.is_active ? 'Active' : 'Inactive'}</span></td>
                      <td>
                        <button onClick={() => openEdit(m)} className="btn-outline btn-sm"><Pencil size={12} /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile cards — hidden on desktop */}
            <div className="md:hidden divide-y divide-slate-100">
              {items.map((m: any) => (
                <div key={m.id} className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="font-semibold text-slate-800">{m.name}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{m.generic_name || m.category}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className={`badge ${m.is_active ? 'badge-green' : 'badge-gray'}`}>{m.is_active ? 'Active' : 'Inactive'}</span>
                      <button onClick={() => openEdit(m)} className="btn-outline btn-sm"><Pencil size={12} /></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="bg-slate-50 rounded-lg p-2 text-center">
                      <p className="text-slate-400">Stock</p>
                      <p className={`font-bold text-sm ${m.total_available_units <= m.min_stock_units ? 'text-red-600' : 'text-emerald-600'}`}>{m.total_available_units}</p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2 text-center">
                      <p className="text-slate-400">GST</p>
                      <p className="font-bold text-sm text-slate-700">{m.gst_rate}%</p>
                    </div>
                    <div className="bg-slate-50 rounded-lg p-2 text-center">
                      <p className="text-slate-400">Per Strip</p>
                      <p className="font-bold text-sm text-slate-700">{m.units_per_strip}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Modal */}
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Medicine' : 'Add Medicine'} width="max-w-2xl">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Medicine Name *"><input className="input" value={form.name} onChange={f('name')} /></FormField>
          <FormField label="Generic Name"><input className="input" value={form.generic_name} onChange={f('generic_name')} /></FormField>
          <FormField label="Manufacturer"><input className="input" value={form.manufacturer} onChange={f('manufacturer')} /></FormField>
          <FormField label="Category">
            <select className="input" value={form.category} onChange={f('category')}>
              <option value="">Select</option>
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
          </FormField>
          <FormField label="HSN Code"><input className="input" value={form.hsn_code} onChange={f('hsn_code')} /></FormField>
          <FormField label="GST Rate (%)"><input className="input" type="number" value={form.gst_rate} onChange={f('gst_rate')} /></FormField>
          <FormField label="Units per Strip"><input className="input" type="number" value={form.units_per_strip} onChange={f('units_per_strip')} /></FormField>
          <FormField label="Unit Label"><input className="input" value={form.unit_label} onChange={f('unit_label')} placeholder="Tablet / ml" /></FormField>
          <FormField label="Min Stock (units)"><input className="input" type="number" value={form.min_stock_units} onChange={f('min_stock_units')} /></FormField>
          <FormField label="Description"><input className="input" value={form.description} onChange={f('description')} /></FormField>
        </div>
        <div className="flex justify-end gap-3 mt-5">
          <button onClick={() => setOpen(false)} className="btn-outline">Cancel</button>
          <button onClick={save} className="btn-primary"><Package size={14} /> {editing ? 'Update' : 'Add'}</button>
        </div>
      </Modal>
    </div>
  )
}