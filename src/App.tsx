import { useCallback, useEffect, useState } from "react";
import { api } from "./services/api";
import type { AppConfig, Book, DashboardStats, Loan, Member } from "./types";
import StatCard from "./components/StatCard";
import BookManager from "./components/BookManager";
import MemberManager from "./components/MemberManager";
import LoanManager from "./components/LoanManager";

const emptyStats: DashboardStats = {
  total_books: 0, total_members: 0, active_loans: 0, overdue_loans: 0, fines_collected: 0,
};

export default function App() {
  const [books, setBooks] = useState<Book[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [stats, setStats] = useState<DashboardStats>(emptyStats);
  const [config, setConfig] = useState<AppConfig>({ loan_days: 14, fine_per_day: 2, currency: "INR" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    const [bookData, memberData, loanData, statData, configData] = await Promise.all([
      api.books(), api.members(), api.loans(), api.dashboard(), api.config(),
    ]);
    setBooks(bookData); setMembers(memberData); setLoans(loanData);
    setStats(statData); setConfig(configData);
  }, []);

  useEffect(() => {
    refresh().catch(() => setError("Cannot connect to the Python API. Start the backend at http://127.0.0.1:8000 and refresh this page."))
      .finally(() => setLoading(false));
  }, [refresh]);

  async function perform(action: () => Promise<unknown>, success: string) {
    setError(""); setNotice("");
    try { await action(); await refresh(); setNotice(success); }
    catch (err) { setError(err instanceof Error ? err.message : "Something went wrong."); }
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#"><span className="brand-mark">L</span><span>LIBRARY<span className="brand-light">DESK</span><small>FINE & DUE DATE MANAGER</small></span></a>
        <div className="topbar-right"><span className="live-dot"></span> Local library system <span className="date-chip">{new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</span></div>
      </header>

      <section className="hero">
        <div><p className="eyebrow hero-eyebrow">LIBRARY MANAGEMENT / OVERVIEW</p><h1>Good day. <em>Let's keep things in order.</em></h1><p className="hero-copy">Track your collection, manage member borrowing, and keep overdue fines clear and simple.</p></div>
        <div className="rule-card"><span>STANDARD LOAN PERIOD</span><strong>{config.loan_days} <small>days</small></strong><span>DAILY OVERDUE FINE · ₹{config.fine_per_day.toFixed(2)}</span></div>
      </section>

      {error && <div className="alert error-alert">{error}</div>}
      {notice && <div className="alert success-alert">{notice}</div>}

      <section className="stats-grid">
        <StatCard label="Book titles" value={stats.total_books} detail="In your collection" icon="▤" />
        <StatCard label="Members" value={stats.total_members} detail="Registered readers" icon="♙" />
        <StatCard label="On loan" value={stats.active_loans} detail="Currently borrowed" icon="↗" />
        <StatCard label="Overdue" value={stats.overdue_loans} detail="Need attention" icon="◷" />
        <StatCard label="Fines collected" value={`₹${stats.fines_collected.toFixed(2)}`} detail="From returned books" icon="₹" />
      </section>

      {loading ? <div className="loading">Loading your library...</div> : <>
        <div className="content-grid">
          <BookManager books={books} onAdd={data => perform(() => api.addBook(data), "Book added successfully.")} />
          <MemberManager members={members} onAdd={data => perform(() => api.addMember(data), "Member registered successfully.")} />
        </div>
        <LoanManager books={books} members={members} loans={loans}
          onIssue={data => perform(() => api.issueBook(data), "Book issued. Due date calculated successfully.")}
          onReturn={id => perform(() => api.returnBook(id), "Book returned and fine calculated successfully.")}
        />
      </>}

      <footer><span>LIBRARY DESK</span><span>Built with React · TypeScript · Python FastAPI · SQLite</span></footer>
    </main>
  );
}
