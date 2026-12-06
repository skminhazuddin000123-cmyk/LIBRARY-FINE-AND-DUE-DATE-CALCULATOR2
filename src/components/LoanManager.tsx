import { useState, type FormEvent } from "react";
import type { Book, Loan, Member } from "../types";

interface Props {
  books: Book[];
  members: Member[];
  loans: Loan[];
  onIssue: (data: { book_id: number; member_id: number }) => Promise<void>;
  onReturn: (loanId: number) => Promise<void>;
}

export default function LoanManager({ books, members, loans, onIssue, onReturn }: Props) {
  const [bookId, setBookId] = useState("");
  const [memberId, setMemberId] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try { await onIssue({ book_id: Number(bookId), member_id: Number(memberId) }); setBookId(""); setMemberId(""); }
    finally { setBusy(false); }
  }

  return (
    <section className="panel">
      <div className="section-heading"><div><p className="eyebrow">CIRCULATION</p><h2>Issue & return</h2></div><span className="count-pill">{loans.length} records</span></div>
      <form className="form-grid issue-form" onSubmit={submit}>
        <label>Select book<select required value={bookId} onChange={e => setBookId(e.target.value)}><option value="">Choose a book</option>{books.filter(b => b.available_copies > 0).map(b => <option key={b.id} value={b.id}>{b.title} ({b.available_copies} available)</option>)}</select></label>
        <label>Select member<select required value={memberId} onChange={e => setMemberId(e.target.value)}><option value="">Choose a member</option>{members.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
        <button className="primary-button" disabled={busy || !books.some(b => b.available_copies > 0) || !members.length}>{busy ? "Issuing..." : "Issue book"}</button>
      </form>
      <div className="table-wrap"><table><thead><tr><th>Book / Member</th><th>Issue date</th><th>Due date</th><th>Status</th><th>Fine</th><th>Action</th></tr></thead><tbody>
        {loans.map(loan => {
          const overdue = !loan.return_date && loan.due_date < new Date().toISOString().slice(0, 10);
          return <tr key={loan.id}>
            <td><strong>{loan.book_title}</strong><small>{loan.member_name}</small></td>
            <td>{loan.issue_date}</td><td>{loan.due_date}</td>
            <td><span className={`status ${loan.return_date ? "returned" : overdue ? "overdue" : "active"}`}>{loan.return_date ? "Returned" : overdue ? "Overdue" : "Active"}</span></td>
            <td>₹{Number(loan.estimated_fine).toFixed(2)}</td>
            <td>{!loan.return_date ? <button className="text-button" onClick={() => onReturn(loan.id)}>Return</button> : <span className="muted">—</span>}</td>
          </tr>;
        })}
        {!loans.length && <tr><td colSpan={6} className="empty">No loan records yet. Issue a book to get started.</td></tr>}
      </tbody></table></div>
    </section>
  );
}
