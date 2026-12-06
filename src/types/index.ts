export interface Book {
  id: number;
  title: string;
  author: string;
  total_copies: number;
  available_copies: number;
}

export interface Member {
  id: number;
  name: string;
  email: string;
}

export interface Loan {
  id: number;
  book_id: number;
  member_id: number;
  issue_date: string;
  due_date: string;
  return_date: string | null;
  fine_amount: number;
  book_title: string;
  member_name: string;
  member_email: string;
  overdue_days: number;
  estimated_fine: number;
}

export interface DashboardStats {
  total_books: number;
  total_members: number;
  active_loans: number;
  overdue_loans: number;
  fines_collected: number;
}

export interface AppConfig {
  loan_days: number;
  fine_per_day: number;
  currency: string;
}
