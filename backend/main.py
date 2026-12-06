"""FastAPI backend for the Library Fine and Due Date Calculator."""

from contextlib import asynccontextmanager
from datetime import date, timedelta
from pathlib import Path
import os
import sqlite3
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, EmailStr, ConfigDict

BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = Path(os.getenv("DATABASE_PATH", str(BASE_DIR / "library.db")))
LOAN_DAYS = int(os.getenv("LOAN_DAYS", "14"))
FINE_PER_DAY = float(os.getenv("FINE_PER_DAY", "2.0"))


def get_connection():
    DATABASE_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DATABASE_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    return conn


def init_db():
    with get_connection() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            author TEXT NOT NULL,
            total_copies INTEGER NOT NULL CHECK(total_copies >= 1),
            available_copies INTEGER NOT NULL CHECK(
                available_copies >= 0 AND available_copies <= total_copies
            ),
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
        CREATE TABLE IF NOT EXISTS loans (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            book_id INTEGER NOT NULL REFERENCES books(id),
            member_id INTEGER NOT NULL REFERENCES members(id),
            issue_date TEXT NOT NULL,
            due_date TEXT NOT NULL,
            return_date TEXT,
            fine_amount REAL NOT NULL DEFAULT 0
        );
        """)


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="Library Fine and Due Date Calculator API",
    description="Manage books, members, loans, due dates and overdue fines.",
    version="1.0.0",
    lifespan=lifespan,
)

allowed_origins = os.getenv("ALLOWED_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class BookCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    author: str = Field(min_length=1, max_length=150)
    total_copies: int = Field(ge=1, le=10000)


class MemberCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    email: EmailStr


class IssueRequest(BaseModel):
    book_id: int = Field(gt=0)
    member_id: int = Field(gt=0)
    issue_date: Optional[date] = None


class ReturnRequest(BaseModel):
    return_date: Optional[date] = None


def as_dict(row):
    return dict(row) if row is not None else None


def due_date_for(issue_date: date) -> date:
    return issue_date + timedelta(days=LOAN_DAYS)


def overdue_days(due_date: date, return_date: date) -> int:
    return max((return_date - due_date).days, 0)


def fine_for(due_date: date, return_date: date) -> float:
    return round(overdue_days(due_date, return_date) * FINE_PER_DAY, 2)


@app.get("/")
def root():
    return {"message": "Library Fine and Due Date Calculator API", "docs": "/docs"}


@app.get("/api/health")
def health():
    return {"status": "ok", "database": "connected"}


@app.get("/api/config")
def get_config():
    return {"loan_days": LOAN_DAYS, "fine_per_day": FINE_PER_DAY, "currency": "INR"}


@app.get("/api/dashboard")
def dashboard():
    with get_connection() as conn:
        books = conn.execute("SELECT COUNT(*) AS n FROM books").fetchone()["n"]
        members = conn.execute("SELECT COUNT(*) AS n FROM members").fetchone()["n"]
        active = conn.execute(
            "SELECT COUNT(*) AS n FROM loans WHERE return_date IS NULL"
        ).fetchone()["n"]
        overdue = conn.execute(
            "SELECT COUNT(*) AS n FROM loans WHERE return_date IS NULL AND due_date < ?",
            (date.today().isoformat(),),
        ).fetchone()["n"]
        collected = conn.execute(
            "SELECT COALESCE(SUM(fine_amount), 0) AS n FROM loans WHERE return_date IS NOT NULL"
        ).fetchone()["n"]
    return {
        "total_books": books,
        "total_members": members,
        "active_loans": active,
        "overdue_loans": overdue,
        "fines_collected": round(float(collected), 2),
    }


@app.get("/api/books")
def list_books():
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM books ORDER BY title").fetchall()
    return [as_dict(row) for row in rows]


@app.post("/api/books", status_code=201)
def add_book(payload: BookCreate):
    title, author = payload.title.strip(), payload.author.strip()
    if not title or not author:
        raise HTTPException(400, "Book title and author are required.")
    with get_connection() as conn:
        cursor = conn.execute(
            """INSERT INTO books(title, author, total_copies, available_copies)
               VALUES (?, ?, ?, ?)""",
            (title, author, payload.total_copies, payload.total_copies),
        )
        row = conn.execute("SELECT * FROM books WHERE id = ?", (cursor.lastrowid,)).fetchone()
    return as_dict(row)


@app.get("/api/members")
def list_members():
    with get_connection() as conn:
        rows = conn.execute("SELECT * FROM members ORDER BY name").fetchall()
    return [as_dict(row) for row in rows]


@app.post("/api/members", status_code=201)
def add_member(payload: MemberCreate):
    try:
        with get_connection() as conn:
            cursor = conn.execute(
                "INSERT INTO members(name, email) VALUES (?, ?)",
                (payload.name.strip(), str(payload.email).lower()),
            )
            row = conn.execute(
                "SELECT * FROM members WHERE id = ?", (cursor.lastrowid,)
            ).fetchone()
        return as_dict(row)
    except sqlite3.IntegrityError:
        raise HTTPException(409, "A member with this email already exists.")


@app.get("/api/loans")
def list_loans(status: str = "all"):
    today = date.today().isoformat()
    query = """
        SELECT loans.*, books.title AS book_title, members.name AS member_name,
               members.email AS member_email
        FROM loans
        JOIN books ON books.id = loans.book_id
        JOIN members ON members.id = loans.member_id
    """
    if status == "active":
        query += " WHERE loans.return_date IS NULL"
    elif status == "overdue":
        query += " WHERE loans.return_date IS NULL AND loans.due_date < ?"
    elif status == "returned":
        query += " WHERE loans.return_date IS NOT NULL"
    elif status != "all":
        raise HTTPException(400, "Status must be all, active, overdue or returned.")
    query += " ORDER BY loans.due_date"
    with get_connection() as conn:
        rows = conn.execute(query, (today,) if status == "overdue" else ()).fetchall()
    result = []
    for row in rows:
        item = as_dict(row)
        item["overdue_days"] = overdue_days(
            date.fromisoformat(item["due_date"]),
            date.today() if item["return_date"] is None else date.fromisoformat(item["return_date"]),
        )
        if item["return_date"] is None:
            item["estimated_fine"] = fine_for(
                date.fromisoformat(item["due_date"]), date.today()
            )
        else:
            item["estimated_fine"] = item["fine_amount"]
        result.append(item)
    return result


@app.post("/api/loans", status_code=201)
def issue_book(payload: IssueRequest):
    issue_date = payload.issue_date or date.today()
    due_date = due_date_for(issue_date)
    with get_connection() as conn:
        book = conn.execute("SELECT * FROM books WHERE id = ?", (payload.book_id,)).fetchone()
        member = conn.execute("SELECT * FROM members WHERE id = ?", (payload.member_id,)).fetchone()
        if book is None:
            raise HTTPException(404, "Book was not found.")
        if member is None:
            raise HTTPException(404, "Member was not found.")
        if book["available_copies"] < 1:
            raise HTTPException(409, "No copies of this book are currently available.")
        conn.execute(
            "UPDATE books SET available_copies = available_copies - 1 WHERE id = ?",
            (payload.book_id,),
        )
        cursor = conn.execute(
            """INSERT INTO loans(book_id, member_id, issue_date, due_date)
               VALUES (?, ?, ?, ?)""",
            (payload.book_id, payload.member_id, issue_date.isoformat(), due_date.isoformat()),
        )
        loan_id = cursor.lastrowid
    return {
        "id": loan_id,
        "book_id": payload.book_id,
        "member_id": payload.member_id,
        "issue_date": issue_date.isoformat(),
        "due_date": due_date.isoformat(),
        "loan_days": LOAN_DAYS,
        "message": "Book issued successfully.",
    }


@app.post("/api/loans/{loan_id}/return")
def return_book(loan_id: int, payload: ReturnRequest):
    return_date = payload.return_date or date.today()
    with get_connection() as conn:
        loan = conn.execute("SELECT * FROM loans WHERE id = ?", (loan_id,)).fetchone()
        if loan is None:
            raise HTTPException(404, "Loan was not found.")
        if loan["return_date"] is not None:
            raise HTTPException(409, "This book has already been returned.")
        due_date = date.fromisoformat(loan["due_date"])
        fine = fine_for(due_date, return_date)
        conn.execute(
            "UPDATE loans SET return_date = ?, fine_amount = ? WHERE id = ?",
            (return_date.isoformat(), fine, loan_id),
        )
        conn.execute(
            "UPDATE books SET available_copies = available_copies + 1 WHERE id = ?",
            (loan["book_id"],),
        )
    return {
        "loan_id": loan_id,
        "return_date": return_date.isoformat(),
        "overdue_days": overdue_days(due_date, return_date),
        "fine_amount": fine,
        "message": "Book returned successfully.",
    }


@app.get("/api/fine-preview")
def fine_preview(due_date: date, return_date: Optional[date] = None):
    actual_return = return_date or date.today()
    days = overdue_days(due_date, actual_return)
    return {
        "due_date": due_date.isoformat(),
        "return_date": actual_return.isoformat(),
        "overdue_days": days,
        "fine_per_day": FINE_PER_DAY,
        "fine_amount": fine_for(due_date, actual_return),
    }
