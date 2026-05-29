import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Edit2, Trash2, Users, MapPin, DollarSign, Building2 } from 'lucide-react'
import { departmentsApi } from '../services/api'
import { Department } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'

interface DepartmentModalProps {
  department?: Department
  onClose: () => void
  onSave: (data: Partial<Department>) => void
  loading: boolean
}

function DepartmentModal({ department, onClose, onSave, loading }: DepartmentModalProps) {
  const [form, setForm] = useState({
    name: department?.name ?? '',
    description: department?.description ?? '',
    location: department?.location ?? '',
    budget: department?.budget?.toString() ?? '',
  })

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({ ...form, budget: form.budget ? Number(form.budget) : undefined })
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{department ? 'Edit Department' : 'New Department'}</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="label">Department Name *</label>
            <input className="input" value={form.name} onChange={e => set('name', e.target.value)} required placeholder="e.g. Engineering" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input resize-none h-24" value={form.description} onChange={e => set('description', e.target.value)} placeholder="Brief description…" />
          </div>
          <div>
            <label className="label">Office Location</label>
            <input className="input" value={form.location} onChange={e => set('location', e.target.value)} placeholder="e.g. Block A, Floor 3" />
          </div>
          <div>
            <label className="label">Annual Budget ($)</label>
            <input type="number" className="input" value={form.budget} onChange={e => set('budget', e.target.value)} placeholder="500000" min="0" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? 'Saving…' : department ? 'Update' : 'Create Department'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Departments() {
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState<Department | null | undefined>(undefined)
  const qc = useQueryClient()

  const { data: departments = [], isLoading } = useQuery({
    queryKey: ['departments', search],
    queryFn: () => departmentsApi.list({ search: search || undefined }).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: Partial<Department>) => departmentsApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['departments'] }); toast.success('Department created!'); setModal(undefined) },
    onError: (e: { response?: { data?: { detail?: string } } }) => toast.error(e.response?.data?.detail ?? 'Failed to create'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Department> }) => departmentsApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['departments'] }); toast.success('Department updated!'); setModal(undefined) },
    onError: (e: { response?: { data?: { detail?: string } } }) => toast.error(e.response?.data?.detail ?? 'Failed to update'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => departmentsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['departments'] }); toast.success('Department deleted') },
    onError: (e: { response?: { data?: { detail?: string } } }) => toast.error(e.response?.data?.detail ?? 'Cannot delete: employees still assigned'),
  })

  const handleSave = (data: Partial<Department>) => {
    if (modal) updateMutation.mutate({ id: modal.id, data })
    else createMutation.mutate(data)
  }

  const isMutating = createMutation.isPending || updateMutation.isPending

  const deptColors = ['bg-blue-500', 'bg-purple-500', 'bg-emerald-500', 'bg-orange-500', 'bg-pink-500', 'bg-cyan-500']

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Departments</h1>
          <p className="text-sm text-gray-400 mt-0.5">{departments.length} departments</p>
        </div>
        <button onClick={() => setModal(null)} className="btn-primary">
          <Plus size={16} /> New Department
        </button>
      </div>

      {/* Search */}
      <div className="card p-4">
        <div className="relative max-w-sm">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9 py-2 text-sm"
            placeholder="Search departments…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Cards grid */}
      {isLoading ? <LoadingSpinner /> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {departments.length === 0 ? (
            <div className="col-span-full text-center py-16 text-gray-400">
              <Building2 size={48} className="mx-auto mb-4 text-gray-200" />
              <p>No departments yet. Create one to get started.</p>
            </div>
          ) : (
            (departments as Department[]).map((dept: Department, i: number) => (
              <div key={dept.id} className="card p-5 hover:shadow-md transition-shadow group">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl ${deptColors[i % deptColors.length]} flex items-center justify-center shadow-sm`}>
                    <Building2 className="w-6 h-6 text-white" />
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => setModal(dept)}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => {
                        if (confirm(`Delete "${dept.name}"?`)) deleteMutation.mutate(dept.id)
                      }}
                      className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                <h3 className="font-bold text-gray-900 text-lg">{dept.name}</h3>
                {dept.description && <p className="text-sm text-gray-400 mt-1 line-clamp-2">{dept.description}</p>}

                <div className="mt-4 space-y-2">
                  <div className="flex items-center gap-2 text-sm text-gray-500">
                    <Users size={14} className="text-gray-300" />
                    <span><b className="text-gray-800">{dept.employee_count}</b> employees</span>
                  </div>
                  {dept.location && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <MapPin size={14} className="text-gray-300" />
                      {dept.location}
                    </div>
                  )}
                  {dept.budget && (
                    <div className="flex items-center gap-2 text-sm text-gray-500">
                      <DollarSign size={14} className="text-gray-300" />
                      ${dept.budget.toLocaleString()} budget
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {modal !== undefined && (
        <DepartmentModal
          department={modal ?? undefined}
          onClose={() => setModal(undefined)}
          onSave={handleSave}
          loading={isMutating}
        />
      )}
    </div>
  )
}
