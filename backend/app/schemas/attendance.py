from pydantic import BaseModel
from typing import Optional
from datetime import date, datetime
from ..models.attendance import AttendanceStatus


class AttendanceBase(BaseModel):
    employee_id: int
    date: date
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    status: AttendanceStatus = AttendanceStatus.present
    notes: Optional[str] = None


class AttendanceCreate(AttendanceBase):
    pass


class AttendanceUpdate(BaseModel):
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    status: Optional[AttendanceStatus] = None
    notes: Optional[str] = None
    work_hours: Optional[float] = None


class EmployeeBrief(BaseModel):
    id: int
    employee_id: str
    first_name: str
    last_name: str
    position: str
    model_config = {"from_attributes": True}


class AttendanceResponse(AttendanceBase):
    id: int
    work_hours: Optional[float] = None
    employee: Optional[EmployeeBrief] = None
    created_at: datetime

    model_config = {"from_attributes": True}
