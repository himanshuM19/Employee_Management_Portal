export type UserRole = 'admin' | 'hr' | 'employee'
export type EmployeeStatus = 'active' | 'inactive' | 'on_leave'
export type AttendanceStatus = 'present' | 'absent' | 'late' | 'half_day' | 'on_leave'
export type Gender = 'male' | 'female' | 'other'

export interface User {
  id: number
  email: string
  username: string
  role: UserRole
  is_active: boolean
  created_at: string
}

export interface Department {
  id: number
  name: string
  description?: string
  location?: string
  budget?: number
  employee_count: number
  created_at: string
  updated_at: string
}

export interface Employee {
  id: number
  employee_id: string
  first_name: string
  last_name: string
  email: string
  phone?: string
  position: string
  salary?: number
  hire_date: string
  birth_date?: string
  gender?: Gender
  address?: string
  status: EmployeeStatus
  avatar_url?: string
  department_id: number
  department?: { id: number; name: string }
  created_at: string
  updated_at: string
}

export interface Attendance {
  id: number
  employee_id: number
  date: string
  check_in?: string
  check_out?: string
  status: AttendanceStatus
  work_hours?: number
  notes?: string
  employee?: {
    id: number
    employee_id: string
    first_name: string
    last_name: string
    position: string
  }
  created_at: string
}

export interface DashboardStats {
  total_employees: number
  active_employees: number
  total_departments: number
  today_present: number
  today_absent: number
  today_late: number
  attendance_rate: number
}

export interface AuthToken {
  access_token: string
  token_type: string
  user: User
}
