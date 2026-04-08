'use client'
import { useEffect, useState } from 'react'
import { suppliersApi } from '@/lib/api'
import { Modal, FormField, Empty, Spinner } from '@/components/ui'
import { Plus, Search, Pencil } from 'lucide-react'
import toast from 'react-hot-toast'

const INIT = { name: '', contact_person: '', phone: '', email: '', address: '', gst_number: '', drug_license_number: '' }

export default function SuppliersPage() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState(INIT)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    try { const r = await suppliersApi.list({ search: search || undefined }); setItems(r.data) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [search])

  const openAdd = () => { setEditing(null); setForm(INIT); setOpen(true) }
  const openEdit = (s: any) => { setEditing(s); setForm({ ...s }); setOpen(true) }

  const save = async () => {
    try {
      editing ? await suppliersApi.update(editing.id, form) : await suppliersApi.create(form)
      toast.success(editing ? 'Updated' : 'Supplier added')
      setOpen(false); load()
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Error') }
  }

  const f = (k: string) => (e: any) => setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" placeholder="Search suppliers…" value={search}
            onChange={e => setSearch(e.target.value)} />
        </div>
        <button onClick={openAdd} className="btn-primary"><Plus size={14} /> Add Supplier</button>
      </div>

      <div className="card overflow-hidden">
        {loading ? <Spinner /> : items.length === 0 ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead>
                <tr><th>Name</th><th>Contact</th><th>Phone</th><th>GST No</th><th>Drug License</th><th>Status</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {items.map((s: any) => (
                  <tr key={s.id}>
                    <td className="font-medium">{s.name}</td>
                    <td>{s.contact_person || '—'}</td>
                    <td>{s.phone || '—'}</td>
                    <td className="font-mono text-xs">{s.gst_number || '—'}</td>
                    <td className="text-xs">{s.drug_license_number || '—'}</td>
                    <td><span className={`badge ${s.is_active ? 'badge-green' : 'badge-gray'}`}>{s.is_active ? 'Active' : 'Inactive'}</span></td>
                    <td>
                      <button onClick={() => openEdit(s)} className="btn-outline btn-sm"><Pencil size={12} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Supplier' : 'Add Supplier'} width="max-w-xl">
        <div className="grid grid-cols-2 gap-4">
          {[['name','Name *'],['contact_person','Contact Person'],['phone','Phone'],['email','Email'],['gst_number','GST Number'],['drug_license_number','Drug License No']].map(([k, l]) => (
            <FormField key={k} label={l}>
              <input className="input" value={(form as any)[k]} onChange={f(k)} />
            </FormField>
          ))}
          <div className="col-span-2">
            <FormField label="Address">
              <textarea className="input h-20 resize-none" value={form.address} onChange={f('address')} />
            </FormField>
          </div>
        </div>
        <div className="flex justify-end gap-3 mt-6">
          <button onClick={() => setOpen(false)} className="btn-outline">Cancel</button>
          <button onClick={save} className="btn-primary">{editing ? 'Update' : 'Add Supplier'}</button>
        </div>
      </Modal>
    </div>
  )
}
