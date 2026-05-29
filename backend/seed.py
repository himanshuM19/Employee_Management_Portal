"""
Seed the database with realistic demo data.
Run: python seed.py
"""
import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

from datetime import date, datetime, timedelta, timezone
import random
from app.database import SessionLocal, engine, Base
from app.models import User, Department, Employee, Attendance
from app.models.user import UserRole
from app.models.employee import EmployeeStatus, Gender
from app.models.attendance import AttendanceStatus
from app.core.security import get_password_hash

Base.metadata.create_all(bind=engine)

db = SessionLocal()

departments_data = [
    {"name": "Engineering", "description": "Software development and infrastructure", "location": "Block A, Floor 3", "budget": 500000},
    {"name": "Human Resources", "description": "People operations and recruitment", "location": "Block B, Floor 1", "budget": 150000},
    {"name": "Product", "description": "Product strategy and design", "location": "Block A, Floor 2", "budget": 200000},
    {"name": "Marketing", "description": "Brand, growth and communications", "location": "Block C, Floor 1", "budget": 180000},
    {"name": "Finance", "description": "Financial planning and accounting", "location": "Block B, Floor 2", "budget": 120000},
    {"name": "Operations", "description": "Business operations and logistics", "location": "Block D, Floor 1", "budget": 100000},
]

employees_data = [
    ("Alice", "Johnson", "alice@emp.com", "Senior Engineer", 95000, "Engineering", Gender.female),
    ("Bob", "Smith", "bob@emp.com", "Backend Developer", 78000, "Engineering", Gender.male),
    ("Carol", "Williams", "carol@emp.com", "Frontend Developer", 75000, "Engineering", Gender.female),
    ("David", "Brown", "david@emp.com", "DevOps Engineer", 82000, "Engineering", Gender.male),
    ("Eve", "Davis", "eve@emp.com", "HR Manager", 72000, "Human Resources", Gender.female),
    ("Frank", "Miller", "frank@emp.com", "HR Specialist", 58000, "Human Resources", Gender.male),
    ("Grace", "Wilson", "grace@emp.com", "Product Manager", 90000, "Product", Gender.female),
    ("Henry", "Moore", "henry@emp.com", "UX Designer", 70000, "Product", Gender.male),
    ("Iris", "Taylor", "iris@emp.com", "Marketing Lead", 68000, "Marketing", Gender.female),
    ("James", "Anderson", "james@emp.com", "Content Strategist", 55000, "Marketing", Gender.male),
    ("Karen", "Thomas", "karen@emp.com", "CFO", 120000, "Finance", Gender.female),
    ("Leo", "Jackson", "leo@emp.com", "Financial Analyst", 65000, "Finance", Gender.male),
    ("Maria", "White", "maria@emp.com", "Operations Manager", 80000, "Operations", Gender.female),
    ("Noah", "Harris", "noah@emp.com", "Data Analyst", 72000, "Engineering", Gender.male),
    ("Olivia", "Martin", "olivia@emp.com", "QA Engineer", 68000, "Engineering", Gender.female),
]

print("Seeding departments...")
dept_map = {}
for d in departments_data:
    existing = db.query(Department).filter(Department.name == d["name"]).first()
    if not existing:
        dept = Department(**d)
        db.add(dept)
        db.flush()
        dept_map[d["name"]] = dept.id
    else:
        dept_map[d["name"]] = existing.id

db.commit()

print("Creating admin user...")
if not db.query(User).filter(User.username == "admin").first():
    admin = User(
        email="admin@emp.com",
        username="admin",
        hashed_password=get_password_hash("Admin@123"),
        role=UserRole.admin,
    )
    db.add(admin)

if not db.query(User).filter(User.username == "hr").first():
    hr = User(
        email="hr@emp.com",
        username="hr",
        hashed_password=get_password_hash("Hr@123456"),
        role=UserRole.hr,
    )
    db.add(hr)

db.commit()

print("Seeding employees...")
for i, (fn, ln, email, pos, sal, dept_name, gender) in enumerate(employees_data):
    if db.query(Employee).filter(Employee.email == email).first():
        continue
    emp = Employee(
        employee_id=f"EMP{(i+1):04d}",
        first_name=fn,
        last_name=ln,
        email=email,
        phone=f"+1-555-{random.randint(1000,9999)}",
        position=pos,
        salary=sal,
        hire_date=date(2022, random.randint(1, 12), random.randint(1, 28)),
        birth_date=date(1985 + random.randint(0, 15), random.randint(1, 12), random.randint(1, 28)),
        gender=gender,
        status=EmployeeStatus.active,
        department_id=dept_map[dept_name],
    )
    db.add(emp)

db.commit()

print("Seeding attendance for last 14 days...")
employees = db.query(Employee).all()
statuses = [AttendanceStatus.present] * 8 + [AttendanceStatus.late] * 1 + [AttendanceStatus.absent] * 1

for emp in employees:
    for days_ago in range(14, 0, -1):
        att_date = date.today() - timedelta(days=days_ago)
        if att_date.weekday() >= 5:
            continue
        if db.query(Attendance).filter(Attendance.employee_id == emp.id, Attendance.date == att_date).first():
            continue
        att_status = random.choice(statuses)
        check_in = None
        check_out = None
        work_hours = None
        if att_status in (AttendanceStatus.present, AttendanceStatus.late):
            hour = 9 if att_status == AttendanceStatus.present else random.randint(10, 11)
            check_in = datetime(att_date.year, att_date.month, att_date.day, hour, random.randint(0, 59), tzinfo=timezone.utc)
            check_out = datetime(att_date.year, att_date.month, att_date.day, 18, random.randint(0, 30), tzinfo=timezone.utc)
            work_hours = round((check_out - check_in).total_seconds() / 3600, 2)
        att = Attendance(
            employee_id=emp.id,
            date=att_date,
            check_in=check_in,
            check_out=check_out,
            status=att_status,
            work_hours=work_hours,
        )
        db.add(att)

db.commit()
db.close()
print("✅ Database seeded successfully!")
print("\nDemo credentials:")
print("  Admin  → username: admin  | password: Admin@123")
print("  HR     → username: hr     | password: Hr@123456")
