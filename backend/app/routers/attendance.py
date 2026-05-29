from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import func, and_
from typing import List, Optional
from datetime import date, datetime, timezone
from ..database import get_db
from ..models.attendance import Attendance, AttendanceStatus
from ..models.employee import Employee
from ..schemas.attendance import AttendanceCreate, AttendanceUpdate, AttendanceResponse
from ..core.dependencies import get_current_user, require_hr_or_admin
from ..models.user import User

router = APIRouter(prefix="/attendance", tags=["Attendance"])


def compute_hours(check_in: Optional[datetime], check_out: Optional[datetime]) -> Optional[float]:
    if check_in and check_out:
        delta = check_out - check_in
        return round(delta.total_seconds() / 3600, 2)
    return None


@router.get("/", response_model=List[AttendanceResponse])
def list_attendance(
    employee_id: Optional[int] = Query(None),
    date_from: Optional[date] = Query(None),
    date_to: Optional[date] = Query(None),
    status: Optional[AttendanceStatus] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Attendance).options(joinedload(Attendance.employee))

    if employee_id:
        query = query.filter(Attendance.employee_id == employee_id)
    if date_from:
        query = query.filter(Attendance.date >= date_from)
    if date_to:
        query = query.filter(Attendance.date <= date_to)
    if status:
        query = query.filter(Attendance.status == status)

    return query.order_by(Attendance.date.desc()).offset(skip).limit(limit).all()


@router.post("/", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
def create_attendance(
    data: AttendanceCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    if not db.query(Employee).filter(Employee.id == data.employee_id).first():
        raise HTTPException(status_code=404, detail="Employee not found")

    existing = db.query(Attendance).filter(
        and_(Attendance.employee_id == data.employee_id, Attendance.date == data.date)
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Attendance record already exists for this date")

    record = Attendance(**data.model_dump())
    record.work_hours = compute_hours(data.check_in, data.check_out)
    db.add(record)
    db.commit()
    db.refresh(record)
    return db.query(Attendance).options(joinedload(Attendance.employee)).filter(Attendance.id == record.id).first()


@router.get("/today", response_model=List[AttendanceResponse])
def today_attendance(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    today = date.today()
    return (
        db.query(Attendance)
        .options(joinedload(Attendance.employee))
        .filter(Attendance.date == today)
        .all()
    )


@router.get("/{record_id}", response_model=AttendanceResponse)
def get_attendance(
    record_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    record = db.query(Attendance).options(joinedload(Attendance.employee)).filter(Attendance.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    return record


@router.put("/{record_id}", response_model=AttendanceResponse)
def update_attendance(
    record_id: int,
    data: AttendanceUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    record = db.query(Attendance).filter(Attendance.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")

    for field, value in data.model_dump(exclude_none=True).items():
        setattr(record, field, value)

    record.work_hours = compute_hours(record.check_in, record.check_out)
    db.commit()
    return db.query(Attendance).options(joinedload(Attendance.employee)).filter(Attendance.id == record_id).first()


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_attendance(
    record_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    record = db.query(Attendance).filter(Attendance.id == record_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Attendance record not found")
    db.delete(record)
    db.commit()
