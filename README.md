# Library Fine and Due Date Calculator

A full-stack educational library management website built with **React, TypeScript,
Python FastAPI and SQLite**.

## Features

- Dashboard showing book, member, active-loan, overdue and collected-fine counts
- Add and list books
- Register and list members
- Issue books and automatically calculate due dates
- Return books and calculate overdue fines
- View active, overdue and returned loan records
- Responsive interface for desktop and mobile
- Interactive API documentation through FastAPI

## Project structure

```text
Library-Fine-and-Due-Date-Calculator/
├── api/
│   └── index.py
├── backend/
│   ├── __init__.py
│   ├── main.py
│   ├── requirements.txt
│   └── DEPLOYMENT.md
├── public/
│   └── assets/
├── src/
│   ├── components/
│   ├── services/
│   ├── types/
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env.example
├── index.html
├── metadata.json
├── package.json
├── requirements.txt
├── tsconfig.json
├── vercel.json
├── vite.config.ts
├── README.md
└── .gitignore
```

## Requirements

- Python 3.10 or newer
- Node.js 20 or newer (recommended)
- npm (installed with Node.js)
- VS Code

## Run locally on Windows 11

Open two VS Code terminals from the project root.

### Terminal 1 — Python backend

```powershell
py -m venv .venv
.venv\Scripts\activate
py -m pip install -r backend/requirements.txt
py -m uvicorn backend.main:app --reload --port 8000
```

Backend:
- API: http://127.0.0.1:8000
- API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

### Terminal 2 — React frontend

```powershell
npm install
npm run dev
```

Open the local URL printed by Vite, normally:

http://127.0.0.1:5173

Keep both terminals running while using the website.

## Fine calculation defaults

- Standard loan period: 14 days
- Fine per overdue day: ₹2
- Due date = issue date + loan period
- Overdue days = max(return date - due date, 0)
- Fine = overdue days × daily fine rate

Example: A book due on 15 December and returned on 18 December is 3 days late.
At ₹2 per day, the fine is ₹6.

Change `LOAN_DAYS` and `FINE_PER_DAY` environment variables to customize the defaults.

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend |
| GET | `/api/dashboard` | Dashboard counts |
| GET | `/api/books` | List books |
| POST | `/api/books` | Add a book |
| GET | `/api/members` | List members |
| POST | `/api/members` | Register a member |
| GET | `/api/loans` | List loan records |
| POST | `/api/loans` | Issue a book |
| POST | `/api/loans/{id}/return` | Return a book |
| GET | `/api/fine-preview` | Preview a fine |

## Database

The backend creates `backend/library.db` automatically. It contains `books`,
`members` and `loans` tables. The database is local to the machine running the
backend. Do not delete it if you want to keep your demonstration records.

## Deployment note

The local SQLite database is suitable for a classroom demonstration. A typical
serverless deployment does not guarantee persistence for a SQLite file stored
inside the function. For a live multi-user deployment, use a hosted persistent
database such as PostgreSQL. See `backend/DEPLOYMENT.md`.

## Tests / checks

Backend health check:

```powershell
Invoke-RestMethod http://127.0.0.1:8000/api/health
```

Frontend production build:

```powershell
npm run build
```
