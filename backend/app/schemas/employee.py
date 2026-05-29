from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import date, datetime
from ..models.employee import EmployeeStatus, Gender


class EmployeeBase(BaseModel):
    first_name: str
    last_name: str
    email: EmailStr
    phone: Optional[str] = None
    position: str
    salary: Optional[float] = None
    hire_date: date
    birth_date: Optional[date] = None
    gender: Optional[Gender] = None
    address: Optional[str] = None
    status: EmployeeStatus = EmployeeStatus.active
    avatar_url: Optional[str] = None
    department_id: int


class EmployeeCreate(EmployeeBase):
    pass


class EmployeeUpdate(BaseModel):
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[EmailStr] = None
    phone: Optional[str] = None
    position: Optional[str] = None
    salary: Optional[float] = None
    hire_date: Optional[date] = None
    birth_date: Optional[date] = None
    gender: Optional[Gender] = None
    address: Optional[str] = None
    status: Optional[EmployeeStatus] = None
    avatar_url: Optional[str] = None
    department_id: Optional[int] = None


class DepartmentBrief(BaseModel):
    id: int
    name: str
    model_config = {"from_attributes": True}


class EmployeeResponse(EmployeeBase):
    id: int
    employee_id: str
    department: Optional[DepartmentBrief] = None
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
