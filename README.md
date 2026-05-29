# Employee Management Portal

A modern, full-stack web application for managing employees, departments, and attendance records. Built with **FastAPI** (Python) and **React + TypeScript**, featuring JWT authentication, role-based access control, and an analytics dashboard.

## Live Demo Credentials
| Role  | Username | Password    |
|-------|----------|-------------|
| Admin | `admin`  | `Admin@123` |
| HR    | `hr`     | `Hr@123456` |

---

## Tech Stack

### Backend
| Tool | Purpose |
|------|---------|
| **FastAPI** | High-performance async REST API framework |
| **SQLAlchemy** | ORM with SQLite (PostgreSQL-ready) |
| **Pydantic v2** | Data validation and serialization |
| **python-jose** | JWT token generation & verification |
| **passlib + bcrypt** | Secure password hashing |
| **Alembic** | Database migrations |
| **Uvicorn** | ASGI server |

### Frontend
| Tool | Purpose |
|------|---------|
| **React 18** | UI library with hooks |
| **TypeScript** | Type-safe JavaScript |
| **Vite** | Fast dev server & bundler |
| **Tailwind CSS** | Utility-first styling |
| **TanStack Query** | Server state management & caching |
| **Recharts** | Data visualization charts |
| **React Router v6** | Client-side routing |
| **Axios** | HTTP client with interceptors |
| **Lucide React** | Modern icon library |

---

## Features

### Authentication & Authorization
- JWT-based authentication with Bearer tokens
- Role-based access control: **Admin**, **HR**, **Employee**
- Secure password hashing with bcrypt
- Auto-logout on token expiry

### Dashboard
- Real-time stats: total employees, departments, attendance rate
- 7-day attendance trend (area chart)
- Department headcount distribution (donut chart)
- Average salary by department (bar chart)
- Recently joined employees feed

### Employee Management
- Full CRUD with search, filter by department/status, pagination
- Auto-generated employee IDs (EMP0001, EMP0002...)
- Profile: name, contact, position, salary, hire date, gender, address
- Status tracking: Active / Inactive / On Leave

### Department Management
- Create and manage departments with budget & location
- Live employee headcount per department
- Card-based UI with inline edit/delete
- Protected against deletion if employees are assigned

### Attendance Tracking
- Mark attendance: Present / Absent / Late / Half Day / On Leave
- Check-in / check-out time logging
- Automatic work hours calculation
- Filter by employee, date range, status
- Status summary pills (present/late/absent counts)

---

## Project Structure

```
Employee-Management-Portal/
├── backend/
│   ├── app/
│   │   ├── main.py          # FastAPI app entry point
│   │   ├── config.py        # Environment settings
│   │   ├── database.py      # SQLAlchemy setup
│   │   ├── models/          # Database models
│   │   ├── schemas/         # Pydantic schemas
│   │   ├── routers/         # API route handlers
│   │   └── core/            # Auth, security utilities
│   ├── seed.py              # Demo data seeder
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/
│   ├── src/
│   │   ├── components/      # Reusable UI components
│   │   ├── pages/           # Route-level page components
│   │   ├── contexts/        # React contexts (auth)
│   │   ├── services/        # Axios API calls
│   │   └── types/           # TypeScript types
│   ├── package.json
│   └── Dockerfile
├── .github/workflows/ci.yml  # GitHub Actions CI
├── docker-compose.yml
└── README.md
```

---

## Getting Started

### Prerequisites
- Python 3.11+
- Node.js 18+
- Git

### 1. Clone the Repository
```bash
git clone https://github.com/<your-username>/employee-management-portal.git
cd employee-management-portal
```

### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate
# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with your SECRET_KEY

# Seed demo data
python seed.py

# Start the API server
uvicorn app.main:app --reload --port 8000
```

API docs available at: http://localhost:8000/docs

### 3. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start dev server
npm run dev
```

App available at: http://localhost:5173

### 4. Docker (Full Stack)
```bash
# Copy and configure environment
cp backend/.env.example backend/.env

# Start all services
docker-compose up --build
```

App: http://localhost:3000 | API: http://localhost:8000

---

## API Reference

| Method | Endpoint | Description | Auth Required |
|--------|----------|-------------|---------------|
| POST | `/api/v1/auth/login` | Login and receive JWT | No |
| GET | `/api/v1/auth/me` | Get current user | Yes |
| GET | `/api/v1/employees` | List all employees | Yes |
| POST | `/api/v1/employees` | Create employee | HR/Admin |
| PUT | `/api/v1/employees/{id}` | Update employee | HR/Admin |
| DELETE | `/api/v1/employees/{id}` | Delete employee | HR/Admin |
| GET | `/api/v1/departments` | List departments | Yes |
| POST | `/api/v1/departments` | Create department | HR/Admin |
| GET | `/api/v1/attendance` | List attendance | Yes |
| POST | `/api/v1/attendance` | Mark attendance | HR/Admin |
| GET | `/api/v1/dashboard/stats` | Dashboard analytics | Yes |

Full interactive docs: http://localhost:8000/docs

---

## Screenshots

| Dashboard | Employees | Departments | Attendance |
|-----------|-----------|-------------|------------|
| Charts & KPIs | Searchable table | Card-based view | Time tracking |

---

## CI/CD Pipeline

GitHub Actions runs on every push to `main`:
1. **Backend** — Python dependency check + pytest
2. **Frontend** — TypeScript type check + Vite build
3. **Docker** — Builds both container images (main branch only)

---

## Security Highlights
- Passwords hashed with bcrypt (cost factor 12)
- JWT tokens with configurable expiry
- Role-based endpoint protection (Admin > HR > Employee)
- SQL injection prevented via SQLAlchemy ORM
- CORS configured for specific origins
- Input validation on every endpoint via Pydantic

---

## Contributing
Pull requests are welcome. For major changes, please open an issue first.

## License
MIT
