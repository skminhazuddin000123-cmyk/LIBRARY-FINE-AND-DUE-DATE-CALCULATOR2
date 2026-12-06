import type { AppConfig, Book, DashboardStats, Loan, Member } from "../types";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:8000").replace(/\/$/, "");

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const body = await response.json();
      message = body.detail || message;
    } catch {
      // Keep the fallback message if the response is not JSON.
    }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}

export const api = {
  config: () => request<AppConfig>("/api/config"),
  dashboard: () => request<DashboardStats>("/api/dashboard"),
  books: () => request<Book[]>("/api/books"),
  members: () => request<Member[]>("/api/members"),
  loans: (status = "all") => request<Loan[]>(`/api/loans?status=${status}`),
  addBook: (data: { title: string; author: string; total_copies: number }) =>
    request<Book>("/api/books", { method: "POST", body: JSON.stringify(data) }),
  addMember: (data: { name: string; email: string }) =>
    request<Member>("/api/members", { method: "POST", body: JSON.stringify(data) }),
  issueBook: (data: { book_id: number; member_id: number; issue_date?: string }) =>
    request<{ id: number; due_date: string; message: string }>("/api/loans", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  returnBook: (loanId: number) =>
    request<{ fine_amount: number; overdue_days: number; message: string }>(
      `/api/loans/${loanId}/return`,
      { method: "POST", body: JSON.stringify({}) },
    ),
};
