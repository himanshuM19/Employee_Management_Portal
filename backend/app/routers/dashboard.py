from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from datetime import date, timedelta
from ..database import get_db
from ..models.employee import Employee, EmployeeStatus
from ..models.department import Department
from ..models.attendance import Attendance, AttendanceStatus
from ..core.dependencies import get_current_user
from ..models.user import User

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/stats")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    total_employees = db.query(func.count(Employee.id)).scalar()
    active_employees = db.query(func.count(Employee.id)).filter(Employee.status == EmployeeStatus.active).scalar()
    total_departments = db.query(func.count(Department.id)).scalar()

    today = date.today()
    today_present = db.query(func.count(Attendance.id)).filter(
        and_(Attendance.date == today, Attendance.status == AttendanceStatus.present)
    ).scalar()
    today_absent = db.query(func.count(Attendance.id)).filter(
        and_(Attendance.date == today, Attendance.status == AttendanceStatus.absent)
    ).scalar()
    today_late = db.query(func.count(Attendance.id)).filter(
        and_(Attendance.date == today, Attendance.status == AttendanceStatus.late)
    ).scalar()

    attendance_rate = round((today_present / active_employees * 100), 1) if active_employees else 0

    return {
        "total_employees": total_employees,
        "active_employees": active_employees,
        "total_departments": total_departments,
        "today_present": today_present,
        "today_absent": today_absent,
        "today_late": today_late,
        "attendance_rate": attendance_rate,
    }


@router.get("/department-distribution")
def get_department_distribution(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    results = (
        db.query(Department.name, func.count(Employee.id).label("count"))
        .outerjoin(Employee, and_(Employee.department_id == Department.id, Employee.status == EmployeeStatus.active))
        .group_by(Department.id, Department.name)
        .all()
    )
    return [{"name": r.name, "value": r.count} for r in results]


@router.get("/attendance-trend")
def get_attendance_trend(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    today = date.today()
    days = []
    for i in range(6, -1, -1):
        d = today - timedelta(days=i)
        present = db.query(func.count(Attendance.id)).filter(
            and_(Attendance.date == d, Attendance.status == AttendanceStatus.present)
        ).scalar()
        absent = db.query(func.count(Attendance.id)).filter(
            and_(Attendance.date == d, Attendance.status == AttendanceStatus.absent)
        ).scalar()
        late = db.query(func.count(Attendance.id)).filter(
            and_(Attendance.date == d, Attendance.status == AttendanceStatus.late)
        ).scalar()
        days.append({
            "date": d.strftime("%a"),
            "present": present,
            "absent": absent,
            "late": late,
        })
    return days


@router.get("/recent-employees")
def get_recent_employees(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    employees = (
        db.query(Employee)
        .order_by(Employee.created_at.desc())
        .limit(5)
        .all()
    )
    return [
        {
            "id": e.id,
            "name": f"{e.first_name} {e.last_name}",
            "position": e.position,
            "employee_id": e.employee_id,
            "status": e.status,
        }
        for e in employees
    ]


@router.get("/salary-by-department")
def get_salary_by_department(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    results = (
        db.query(Department.name, func.avg(Employee.salary).label("avg_salary"), func.count(Employee.id).label("count"))
        .outerjoin(Employee, Employee.department_id == Department.id)
        .group_by(Department.id, Department.name)
        .all()
    )
    return [
        {"department": r.name, "avg_salary": round(r.avg_salary or 0, 2), "count": r.count}
        for r in results
    ]
