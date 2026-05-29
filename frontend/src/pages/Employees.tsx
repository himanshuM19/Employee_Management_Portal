import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Edit2, Trash2, Mail, Phone, Filter, Download } from 'lucide-react'
import { employeesApi, departmentsApi } from '../services/api'
import { Employee, Department, EmployeeStatus } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'
import { clsx } from 'clsx'

const statusStyle: Record<EmployeeStatus, string> = {
  active: 'bg-green-100 text-green-700',
  inactive: 'bg-gray-100 text-gray-500',
  on_leave: 'bg-yellow-100 text-yellow-700',
}

interface ModalProps {
  employee?: Employee
  departments: Department[]
  onClose: () => void
  onSave: (data: Partial<Employee>) => void
  loading: boolean
}

function EmployeeModal({ employee, departments, onClose, onSave, loading }: ModalProps) {
  const [form, setForm] = useState({
    first_name: employee?.first_name ?? '',
    last_name: employee?.last_name ?? '',
    email: employee?.email ?? '',
    phone: employee?.phone ?? '',
    position: employee?.position ?? '',
    salary: employee?.salary?.toString() ?? '',
    hire_date: employee?.hire_date ?? new Date().toISOString().split('T')[0],
    department_id: employee?.department_id?.toString() ?? departments[0]?.id?.toString() ?? '',
    status: employee?.status ?? 'active',
    gender: employee?.gender ?? '',
    address: employee?.address ?? '',
  })

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      ...form,
      salary: form.salary ? Number(form.salary) : undefined,
      department_id: Number(form.department_id),
      gender: (form.gender as Employee['gender']) || undefined,
      status: form.status as EmployeeStatus,
    })
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] overflow-auto">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{employee ? 'Edit Employee' : 'Add New Employee'}</h2>
          <p className="text-sm text-gray-400 mt-0.5">{employee ? 'Update employee information' : 'Fill in the details below'}</p>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">First Name *</label>
              <input className="input" value={form.first_name} onChange={e => set('first_name', e.target.value)} required />
            </div>
            <div>
              <label className="label">Last Name *</label>
              <input className="input" value={form.last_name} onChange={e => set('last_name', e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Email *</label>
              <input type="email" className="input" value={form.email} onChange={e => set('email', e.target.value)} required />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={e => set('phone', e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Position *</label>
              <input className="input" value={form.position} onChange={e => set('position', e.target.value)} required />
            </div>
            <div>
              <label className="label">Salary ($)</label>
              <input type="number" className="input" value={form.salary} onChange={e => set('salary', e.target.value)} min="0" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Department *</label>
              <select className="input" value={form.department_id} onChange={e => set('department_id', e.target.value)} required>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Hire Date *</label>
              <input type="date" className="input" value={form.hire_date} onChange={e => set('hire_date', e.target.value)} required />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Gender</label>
              <select className="input" value={form.gender} onChange={e => set('gender', e.target.value)}>
                <option value="">Select gender</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="on_leave">On Leave</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Address</label>
            <textarea className="input resize-none h-20" value={form.address} onChange={e => set('address', e.target.value)} />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? 'Saving…' : employee ? 'Update Employee' : 'Add Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function Employees() {
  const [search, setSearch] = useState('')
  const [filterDept, setFilterDept] = useState('')
  const [filterStatus, setFilterStatus] = useState<EmployeeStatus | ''>('')
  const [modalEmployee, setModalEmployee] = useState<Employee | null | undefined>(undefined)
  const qc = useQueryClient()

  const { data: employees = [], isLoading } = useQuery({
    queryKey: ['employees', search, filterDept, filterStatus],
    queryFn: () =>
      employeesApi.list({
        search: search || undefined,
        department_id: filterDept || undefined,
        status: filterStatus || undefined,
      }).then(r => r.data),
  })

  const { data: departments = [] } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.list().then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: Partial<Employee>) => employeesApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employees'] }); toast.success('Employee added!'); setModalEmployee(undefined) },
    onError: (e: { response?: { data?: { detail?: string } } }) => toast.error(e.response?.data?.detail ?? 'Failed to add employee'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Employee> }) => employeesApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employees'] }); toast.success('Employee updated!'); setModalEmployee(undefined) },
    onError: (e: { response?: { data?: { detail?: string } } }) => toast.error(e.response?.data?.detail ?? 'Failed to update'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => employeesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['employees'] }); toast.success('Employee removed') },
    onError: () => toast.error('Failed to delete employee'),
  })

  const handleSave = (data: Partial<Employee>) => {
    if (modalEmployee) updateMutation.mutate({ id: modalEmployee.id, data })
    else createMutation.mutate(data)
  }

  const isMutating = createMutation.isPending || updateMutation.isPending

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
          <p className="text-sm text-gray-400 mt-0.5">{employees.length} total records</p>
        </div>
        <button onClick={() => setModalEmployee(null)} className="btn-primary">
          <Plus size={16} /> Add Employee
        </button>
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9 py-2 text-sm"
            placeholder="Search employees…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="input w-48 py-2 text-sm" value={filterDept} onChange={e => setFilterDept(e.target.value)}>
          <option value="">All departments</option>
          {(departments as Department[]).map((d: Department) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <select className="input w-40 py-2 text-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value as EmployeeStatus | '')}>
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="on_leave">On Leave</option>
        </select>
        <button className="btn-secondary py-2 text-sm">
          <Download size={14} /> Export
        </button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? <LoadingSpinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Employee</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Position</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Department</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Contact</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Salary</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {employees.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-400">No employees found</td></tr>
                ) : (
                  (employees as Employee[]).map((emp: Employee) => (
                    <tr key={emp.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-semibold text-sm flex-shrink-0">
                            {emp.first_name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900">{emp.first_name} {emp.last_name}</p>
                            <p className="text-xs text-gray-400 font-mono">{emp.employee_id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-gray-700">{emp.position}</td>
                      <td className="px-4 py-4">
                        <span className="badge bg-brand-50 text-brand-700">{emp.department?.name}</span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-1 text-gray-500 text-xs">
                            <Mail size={11} /> {emp.email}
                          </div>
                          {emp.phone && <div className="flex items-center gap-1 text-gray-400 text-xs"><Phone size={11} /> {emp.phone}</div>}
                        </div>
                      </td>
                      <td className="px-4 py-4 text-gray-700 font-medium">
                        {emp.salary ? `$${emp.salary.toLocaleString()}` : '—'}
                      </td>
                      <td className="px-4 py-4">
                        <span className={clsx('badge text-xs capitalize', statusStyle[emp.status])}>
                          {emp.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2 justify-end">
                          <button
                            onClick={() => setModalEmployee(emp)}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                          >
                            <Edit2 size={15} />
                          </button>
                          <button
                            onClick={() => {
                              if (confirm(`Delete ${emp.first_name} ${emp.last_name}?`))
                                deleteMutation.mutate(emp.id)
                            }}
                            className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modalEmployee !== undefined && (
        <EmployeeModal
          employee={modalEmployee ?? undefined}
          departments={departments as Department[]}
          onClose={() => setModalEmployee(undefined)}
          onSave={handleSave}
          loading={isMutating}
        />
      )}
    </div>
  )
}
