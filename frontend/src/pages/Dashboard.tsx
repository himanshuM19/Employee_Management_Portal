import { useQuery } from '@tanstack/react-query'
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, Area, AreaChart,
} from 'recharts'
import { Users, Building2, UserCheck, UserX, Clock, TrendingUp } from 'lucide-react'
import { dashboardApi } from '../services/api'
import StatCard from '../components/StatCard'
import LoadingSpinner from '../components/LoadingSpinner'
import { useAuth } from '../contexts/AuthContext'

const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444']

export default function Dashboard() {
  const { user } = useAuth()
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.stats().then((r) => r.data),
  })
  const { data: deptDist } = useQuery({
    queryKey: ['dept-distribution'],
    queryFn: () => dashboardApi.departmentDistribution().then((r) => r.data),
  })
  const { data: trend } = useQuery({
    queryKey: ['attendance-trend'],
    queryFn: () => dashboardApi.attendanceTrend().then((r) => r.data),
  })
  const { data: recentEmployees } = useQuery({
    queryKey: ['recent-employees'],
    queryFn: () => dashboardApi.recentEmployees().then((r) => r.data),
  })
  const { data: salaryData } = useQuery({
    queryKey: ['salary-by-dept'],
    queryFn: () => dashboardApi.salaryByDepartment().then((r) => r.data),
  })

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })

  if (statsLoading) return <LoadingSpinner size="lg" />

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
          <span className="text-brand-600">{user?.username}</span> 👋
        </h1>
        <p className="text-gray-400 text-sm mt-1">{today}</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard title="Total Employees" value={stats?.total_employees ?? 0} icon={Users} color="blue" subtitle={`${stats?.active_employees} active`} />
        <StatCard title="Departments" value={stats?.total_departments ?? 0} icon={Building2} color="purple" subtitle="Across the company" />
        <StatCard title="Present Today" value={stats?.today_present ?? 0} icon={UserCheck} color="green" subtitle={`${stats?.attendance_rate}% attendance rate`} />
        <StatCard title="Absent Today" value={(stats?.today_absent ?? 0) + (stats?.today_late ?? 0)} icon={UserX} color="red" subtitle={`${stats?.today_late} late arrivals`} />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance trend */}
        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold text-gray-900 mb-4">7-Day Attendance Trend</h3>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={trend}>
              <defs>
                <linearGradient id="present" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#9ca3af' }} />
              <YAxis tick={{ fontSize: 12, fill: '#9ca3af' }} />
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
              <Area type="monotone" dataKey="present" stroke="#6366f1" fill="url(#present)" strokeWidth={2} name="Present" />
              <Line type="monotone" dataKey="late" stroke="#f59e0b" strokeWidth={2} dot={false} name="Late" />
              <Line type="monotone" dataKey="absent" stroke="#ef4444" strokeWidth={2} dot={false} name="Absent" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Department distribution */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Headcount by Dept.</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={deptDist} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value">
                {deptDist?.map((_: unknown, i: number) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '11px' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Salary by department */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Avg. Salary by Department</h3>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={salaryData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: '#9ca3af' }} tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`} />
              <YAxis dataKey="department" type="category" tick={{ fontSize: 11, fill: '#9ca3af' }} width={90} />
              <Tooltip
                formatter={(v: number) => [`$${v.toLocaleString()}`, 'Avg Salary']}
                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }}
              />
              <Bar dataKey="avg_salary" fill="#6366f1" radius={[0, 6, 6, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent employees */}
        <div className="card p-5">
          <h3 className="font-semibold text-gray-900 mb-4">Recently Joined</h3>
          <div className="space-y-3">
            {recentEmployees?.map((emp: { id: number; name: string; position: string; employee_id: string; status: string }) => (
              <div key={emp.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-semibold text-sm flex-shrink-0">
                  {emp.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-gray-900 truncate">{emp.name}</p>
                  <p className="text-xs text-gray-400 truncate">{emp.position}</p>
                </div>
                <span className="text-xs text-gray-400 font-mono">{emp.employee_id}</span>
                <span className={`badge text-xs ${emp.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                  {emp.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
