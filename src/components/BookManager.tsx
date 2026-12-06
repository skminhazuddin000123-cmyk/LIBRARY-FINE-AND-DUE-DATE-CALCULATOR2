import { useState, type FormEvent } from "react";
import type { Book } from "../types";

interface Props {
  books: Book[];
  onAdd: (data: { title: string; author: string; total_copies: number }) => Promise<void>;
}

export default function BookManager({ books, onAdd }: Props) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [copies, setCopies] = useState("1");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      await onAdd({ title, author, total_copies: Number(copies) });
      setTitle(""); setAuthor(""); setCopies("1");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="panel">
      <div className="section-heading"><div><p className="eyebrow">COLLECTION</p><h2>Books</h2></div><span className="count-pill">{books.length} titles</span></div>
      <form className="form-grid" onSubmit={submit}>
        <label>Book title<input required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Python Programming" /></label>
        <label>Author<input required value={author} onChange={e => setAuthor(e.target.value)} placeholder="e.g. John Smith" /></label>
        <label className="small-field">Copies<input required type="number" min="1" max="10000" value={copies} onChange={e => setCopies(e.target.value)} /></label>
        <button className="primary-button" disabled={busy}>{busy ? "Adding..." : "＋ Add book"}</button>
      </form>
      <div className="table-wrap"><table><thead><tr><th>Book</th><th>Author</th><th>Available</th><th>Total</th></tr></thead><tbody>
        {books.map(book => <tr key={book.id}><td><strong>{book.title}</strong><small>ID #{book.id}</small></td><td>{book.author}</td><td><span className={book.available_copies ? "available" : "unavailable"}>{book.available_copies}</span></td><td>{book.total_copies}</td></tr>)}
        {!books.length && <tr><td colSpan={4} className="empty">No books yet. Add your first book above.</td></tr>}
      </tbody></table></div>
    </section>
  );
}
