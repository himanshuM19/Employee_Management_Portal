from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload
from sqlalchemy import or_
from typing import List, Optional
from ..database import get_db
from ..models.employee import Employee, EmployeeStatus
from ..models.department import Department
from ..schemas.employee import EmployeeCreate, EmployeeUpdate, EmployeeResponse
from ..core.dependencies import get_current_user, require_hr_or_admin
from ..models.user import User

router = APIRouter(prefix="/employees", tags=["Employees"])


def generate_employee_id(db: Session) -> str:
    count = db.query(Employee).count()
    return f"EMP{(count + 1):04d}"


@router.get("/", response_model=List[EmployeeResponse])
def list_employees(
    search: Optional[str] = Query(None),
    department_id: Optional[int] = Query(None),
    status: Optional[EmployeeStatus] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=200),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Employee).options(joinedload(Employee.department))

    if search:
        query = query.filter(
            or_(
                Employee.first_name.ilike(f"%{search}%"),
                Employee.last_name.ilike(f"%{search}%"),
                Employee.email.ilike(f"%{search}%"),
                Employee.position.ilike(f"%{search}%"),
                Employee.employee_id.ilike(f"%{search}%"),
            )
        )
    if department_id:
        query = query.filter(Employee.department_id == department_id)
    if status:
        query = query.filter(Employee.status == status)

    return query.order_by(Employee.first_name).offset(skip).limit(limit).all()


@router.post("/", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
def create_employee(
    emp_data: EmployeeCreate,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    if not db.query(Department).filter(Department.id == emp_data.department_id).first():
        raise HTTPException(status_code=404, detail="Department not found")
    if db.query(Employee).filter(Employee.email == emp_data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")

    employee = Employee(**emp_data.model_dump(), employee_id=generate_employee_id(db))
    db.add(employee)
    db.commit()
    db.refresh(employee)
    return db.query(Employee).options(joinedload(Employee.department)).filter(Employee.id == employee.id).first()


@router.get("/{emp_id}", response_model=EmployeeResponse)
def get_employee(
    emp_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    employee = db.query(Employee).options(joinedload(Employee.department)).filter(Employee.id == emp_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    return employee


@router.put("/{emp_id}", response_model=EmployeeResponse)
def update_employee(
    emp_id: int,
    emp_data: EmployeeUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    employee = db.query(Employee).filter(Employee.id == emp_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    update_data = emp_data.model_dump(exclude_none=True)
    if "department_id" in update_data:
        if not db.query(Department).filter(Department.id == update_data["department_id"]).first():
            raise HTTPException(status_code=404, detail="Department not found")

    for field, value in update_data.items():
        setattr(employee, field, value)

    db.commit()
    return db.query(Employee).options(joinedload(Employee.department)).filter(Employee.id == emp_id).first()


@router.delete("/{emp_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_employee(
    emp_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr_or_admin),
):
    employee = db.query(Employee).filter(Employee.id == emp_id).first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")
    db.delete(employee)
    db.commit()
