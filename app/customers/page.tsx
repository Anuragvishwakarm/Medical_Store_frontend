'use client'
import { useEffect, useState } from 'react'
import { customersApi } from '@/lib/api'
import { Modal, FormField, Empty, Spinner } from '@/components/ui'
import { Plus, Pencil } from 'lucide-react'
import toast from 'react-hot-toast'

const INIT = { name: '', phone: '', email: '', address: '', doctor_name: '' }

export default function CustomersPage() {
  const [items, setItems] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<any>(null)
  const [form, setForm] = useState(INIT)
  const [search, setSearch] = useState('')

  const load = async () => {
    setLoading(true)
    try { const r = await customersApi.list({ search: search || undefined }); setItems(r.data) }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [search])

  const save = async () => {
    try {
      editing ? await customersApi.update(editing.id, form) : await customersApi.create(form)
      toast.success(editing ? 'Updated' : 'Customer added')
      setOpen(false); load()
    } catch (e: any) { toast.error(e.response?.data?.detail || 'Error') }
  }

  const f = (k: string) => (e: any) => setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <input className="input flex-1 max-w-sm" placeholder="Search name or phone…"
          value={search} onChange={e => setSearch(e.target.value)} />
        <button onClick={() => { setEditing(null); setForm(INIT); setOpen(true) }} className="btn-primary">
          <Plus size={14} /> Add Customer
        </button>
      </div>
      <div className="card overflow-hidden">
        {loading ? <Spinner /> : items.length === 0 ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="table-auto w-full">
              <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Doctor</th><th>Actions</th></tr></thead>
              <tbody>
                {items.map((c: any) => (
                  <tr key={c.id}>
                    <td className="font-medium">{c.name}</td>
                    <td>{c.phone || '—'}</td>
                    <td>{c.email || '—'}</td>
                    <td>{c.doctor_name || '—'}</td>
                    <td>
                      <button onClick={() => { setEditing(c); setForm({ ...c }); setOpen(true) }} className="btn-outline btn-sm">
                        <Pencil size={12} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Edit Customer' : 'Add Customer'}>
        <div className="space-y-3">
          {[['name','Name *'],['phone','Phone'],['email','Email'],['address','Address'],['doctor_name','Doctor Name']].map(([k, l]) => (
            <FormField key={k} label={l}>
              <input className="input" value={(form as any)[k]} onChange={f(k)} />
            </FormField>
          ))}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setOpen(false)} className="btn-outline">Cancel</button>
            <button onClick={save} className="btn-primary">{editing ? 'Update' : 'Add'}</button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
