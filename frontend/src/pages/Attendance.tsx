import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Plus, Search, Edit2, Trash2, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { attendanceApi, employeesApi } from '../services/api'
import { Attendance, AttendanceStatus, Employee } from '../types'
import LoadingSpinner from '../components/LoadingSpinner'
import toast from 'react-hot-toast'
import { clsx } from 'clsx'
import { format } from 'date-fns'

const statusStyle: Record<AttendanceStatus, { cls: string; icon: React.ReactNode }> = {
  present: { cls: 'bg-green-100 text-green-700', icon: <CheckCircle size={12} /> },
  absent: { cls: 'bg-red-100 text-red-700', icon: <XCircle size={12} /> },
  late: { cls: 'bg-yellow-100 text-yellow-700', icon: <AlertCircle size={12} /> },
  half_day: { cls: 'bg-blue-100 text-blue-700', icon: <Clock size={12} /> },
  on_leave: { cls: 'bg-purple-100 text-purple-700', icon: <Clock size={12} /> },
}

interface AttendanceModalProps {
  record?: Attendance
  employees: Employee[]
  onClose: () => void
  onSave: (data: Partial<Attendance>) => void
  loading: boolean
}

function AttendanceModal({ record, employees, onClose, onSave, loading }: AttendanceModalProps) {
  const [form, setForm] = useState({
    employee_id: record?.employee_id?.toString() ?? employees[0]?.id?.toString() ?? '',
    date: record?.date ?? new Date().toISOString().split('T')[0],
    status: record?.status ?? 'present',
    check_in: record?.check_in ? new Date(record.check_in).toISOString().slice(0, 16) : '',
    check_out: record?.check_out ? new Date(record.check_out).toISOString().slice(0, 16) : '',
    notes: record?.notes ?? '',
  })

  const set = (k: string, v: string) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({
      employee_id: Number(form.employee_id),
      date: form.date,
      status: form.status as AttendanceStatus,
      check_in: form.check_in ? new Date(form.check_in).toISOString() : undefined,
      check_out: form.check_out ? new Date(form.check_out).toISOString() : undefined,
      notes: form.notes || undefined,
    })
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl">
        <div className="p-6 border-b border-gray-100">
          <h2 className="text-lg font-bold text-gray-900">{record ? 'Edit Attendance' : 'Mark Attendance'}</h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="label">Employee *</label>
            <select className="input" value={form.employee_id} onChange={e => set('employee_id', e.target.value)} required disabled={!!record}>
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>{emp.first_name} {emp.last_name} ({emp.employee_id})</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Date *</label>
              <input type="date" className="input" value={form.date} onChange={e => set('date', e.target.value)} required />
            </div>
            <div>
              <label className="label">Status *</label>
              <select className="input" value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="present">Present</option>
                <option value="absent">Absent</option>
                <option value="late">Late</option>
                <option value="half_day">Half Day</option>
                <option value="on_leave">On Leave</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Check In</label>
              <input type="datetime-local" className="input" value={form.check_in} onChange={e => set('check_in', e.target.value)} />
            </div>
            <div>
              <label className="label">Check Out</label>
              <input type="datetime-local" className="input" value={form.check_out} onChange={e => set('check_out', e.target.value)} />
            </div>
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input resize-none h-20" value={form.notes} onChange={e => set('notes', e.target.value)} placeholder="Optional notes…" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary flex-1 justify-center">
              {loading ? 'Saving…' : record ? 'Update' : 'Mark Attendance'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function AttendancePage() {
  const [search, setSearch] = useState('')
  const [filterStatus, setFilterStatus] = useState<AttendanceStatus | ''>('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [modal, setModal] = useState<Attendance | null | undefined>(undefined)
  const qc = useQueryClient()

  const { data: attendance = [], isLoading } = useQuery({
    queryKey: ['attendance', filterStatus, dateFrom, dateTo],
    queryFn: () =>
      attendanceApi.list({
        status: filterStatus || undefined,
        date_from: dateFrom || undefined,
        date_to: dateTo || undefined,
      }).then(r => r.data),
  })

  const { data: employees = [] } = useQuery({
    queryKey: ['employees-all'],
    queryFn: () => employeesApi.list({ limit: 200 }).then(r => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: Partial<Attendance>) => attendanceApi.create(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); toast.success('Attendance marked!'); setModal(undefined) },
    onError: (e: { response?: { data?: { detail?: string } } }) => toast.error(e.response?.data?.detail ?? 'Failed'),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Attendance> }) => attendanceApi.update(id, data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); toast.success('Updated!'); setModal(undefined) },
    onError: (e: { response?: { data?: { detail?: string } } }) => toast.error(e.response?.data?.detail ?? 'Failed'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => attendanceApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['attendance'] }); toast.success('Record deleted') },
    onError: () => toast.error('Failed to delete'),
  })

  const handleSave = (data: Partial<Attendance>) => {
    if (modal) updateMutation.mutate({ id: modal.id, data })
    else createMutation.mutate(data)
  }

  const filtered = (attendance as Attendance[]).filter((a: Attendance) => {
    if (!search) return true
    const name = `${a.employee?.first_name ?? ''} ${a.employee?.last_name ?? ''} ${a.employee?.employee_id ?? ''}`.toLowerCase()
    return name.includes(search.toLowerCase())
  })

  const isMutating = createMutation.isPending || updateMutation.isPending

  const summary = {
    present: (attendance as Attendance[]).filter((a: Attendance) => a.status === 'present').length,
    late: (attendance as Attendance[]).filter((a: Attendance) => a.status === 'late').length,
    absent: (attendance as Attendance[]).filter((a: Attendance) => a.status === 'absent').length,
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
          <p className="text-sm text-gray-400 mt-0.5">{attendance.length} records</p>
        </div>
        <button onClick={() => setModal(null)} className="btn-primary">
          <Plus size={16} /> Mark Attendance
        </button>
      </div>

      {/* Summary pills */}
      <div className="flex flex-wrap gap-3">
        {[
          { label: 'Present', value: summary.present, cls: 'bg-green-50 text-green-700 border-green-100' },
          { label: 'Late', value: summary.late, cls: 'bg-yellow-50 text-yellow-700 border-yellow-100' },
          { label: 'Absent', value: summary.absent, cls: 'bg-red-50 text-red-700 border-red-100' },
        ].map(s => (
          <div key={s.label} className={clsx('px-4 py-2 rounded-xl border font-medium text-sm', s.cls)}>
            {s.label}: <span className="font-bold">{s.value}</span>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="card p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-48">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            className="input pl-9 py-2 text-sm"
            placeholder="Search employee…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="input w-40 py-2 text-sm" value={filterStatus} onChange={e => setFilterStatus(e.target.value as AttendanceStatus | '')}>
          <option value="">All statuses</option>
          <option value="present">Present</option>
          <option value="absent">Absent</option>
          <option value="late">Late</option>
          <option value="half_day">Half Day</option>
          <option value="on_leave">On Leave</option>
        </select>
        <input type="date" className="input w-40 py-2 text-sm" value={dateFrom} onChange={e => setDateFrom(e.target.value)} placeholder="From" />
        <input type="date" className="input w-40 py-2 text-sm" value={dateTo} onChange={e => setDateTo(e.target.value)} placeholder="To" />
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        {isLoading ? <LoadingSpinner /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 bg-gray-50">
                  <th className="text-left px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Employee</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Date</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Check In</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Check Out</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Hours</th>
                  <th className="text-left px-4 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                  <th className="text-right px-5 py-3.5 text-xs font-semibold text-gray-500 uppercase tracking-wide">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="text-center py-12 text-gray-400">No attendance records found</td></tr>
                ) : (
                  filtered.map((record: Attendance) => {
                    const s = statusStyle[record.status]
                    return (
                      <tr key={record.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-semibold text-sm flex-shrink-0">
                              {record.employee?.first_name?.charAt(0) ?? '?'}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">
                                {record.employee?.first_name} {record.employee?.last_name}
                              </p>
                              <p className="text-xs text-gray-400">{record.employee?.position}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-4 text-gray-700">
                          {format(new Date(record.date), 'MMM dd, yyyy')}
                        </td>
                        <td className="px-4 py-4 text-gray-700 font-mono text-xs">
                          {record.check_in ? format(new Date(record.check_in), 'HH:mm') : '—'}
                        </td>
                        <td className="px-4 py-4 text-gray-700 font-mono text-xs">
                          {record.check_out ? format(new Date(record.check_out), 'HH:mm') : '—'}
                        </td>
                        <td className="px-4 py-4 text-gray-700">
                          {record.work_hours ? `${record.work_hours}h` : '—'}
                        </td>
                        <td className="px-4 py-4">
                          <span className={clsx('badge text-xs capitalize flex items-center gap-1 w-fit', s.cls)}>
                            {s.icon} {record.status.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 justify-end">
                            <button
                              onClick={() => setModal(record)}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors"
                            >
                              <Edit2 size={15} />
                            </button>
                            <button
                              onClick={() => { if (confirm('Delete this record?')) deleteMutation.mutate(record.id) }}
                              className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {modal !== undefined && (
        <AttendanceModal
          record={modal ?? undefined}
          employees={employees as Employee[]}
          onClose={() => setModal(undefined)}
          onSave={handleSave}
          loading={isMutating}
        />
      )}
    </div>
  )
}
