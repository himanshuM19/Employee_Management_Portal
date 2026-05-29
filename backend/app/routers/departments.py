from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from ..database import get_db
from ..models.department import Department
from ..models.employee import Employee
from ..schemas.department import DepartmentCreate, DepartmentUpdate, DepartmentResponse
from ..core.dependencies import get_current_user, require_hr_or_admin
from ..models.user import User

router = APIRouter(prefix="/departments", tags=["Departments"])


def enrich(dept: Department, db: Session) -> dict:
    count = db.query(func.count(Employee.id)).filter(Employee.department_id == dept.id).scalar()
    data = {c.name: getattr(dept, c.name) for c in dept.__table__.columns}
    data["employee_count"] = count
    return data


@router.get("/", response_model=List[DepartmentResponse])
def list_departments(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Department)
    if search:
        query = query.filter(Department.name.ilike(f"%{search}%"))
    depts = query.order_by(Department.name).all()
    return [enrich(d, db) for d in depts]


@router.post("/", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED)
def create_department(
    dept_data: DepartmentCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    if db.query(Department).filter(Department.name == dept_data.name).first():
        raise HTTPException(status_code=400, detail="Department name already exists")
    dept = Department(**dept_data.model_dump())
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return enrich(dept, db)


@router.get("/{dept_id}", response_model=DepartmentResponse)
def get_department(
    dept_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    return enrich(dept, db)


@router.put("/{dept_id}", response_model=DepartmentResponse)
def update_department(
    dept_id: int,
    dept_data: DepartmentUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")

    for field, value in dept_data.model_dump(exclude_none=True).items():
        setattr(dept, field, value)
    db.commit()
    db.refresh(dept)
    return enrich(dept, db)


@router.delete("/{dept_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_department(
    dept_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    dept = db.query(Department).filter(Department.id == dept_id).first()
    if not dept:
        raise HTTPException(status_code=404, detail="Department not found")
    employee_count = db.query(func.count(Employee.id)).filter(Employee.department_id == dept_id).scalar()
    if employee_count > 0:
        raise HTTPException(status_code=400, detail=f"Cannot delete: {employee_count} employees assigned to this department")
    db.delete(dept)
    db.commit()
