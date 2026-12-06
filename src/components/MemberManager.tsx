import { useState, type FormEvent } from "react";
import type { Member } from "../types";

interface Props {
  members: Member[];
  onAdd: (data: { name: string; email: string }) => Promise<void>;
}

export default function MemberManager({ members, onAdd }: Props) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    try { await onAdd({ name, email }); setName(""); setEmail(""); }
    finally { setBusy(false); }
  }

  return (
    <section className="panel">
      <div className="section-heading"><div><p className="eyebrow">PEOPLE</p><h2>Members</h2></div><span className="count-pill">{members.length} registered</span></div>
      <form className="form-grid member-form" onSubmit={submit}>
        <label>Full name<input required value={name} onChange={e => setName(e.target.value)} placeholder="Member name" /></label>
        <label>Email address<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" /></label>
        <button className="primary-button" disabled={busy}>{busy ? "Saving..." : "＋ Add member"}</button>
      </form>
      <div className="member-list">
        {members.map(member => <div className="member-row" key={member.id}><div className="avatar">{member.name.charAt(0).toUpperCase()}</div><div><strong>{member.name}</strong><small>{member.email}</small></div><span className="member-id">#{member.id}</span></div>)}
        {!members.length && <p className="empty">No members registered yet.</p>}
      </div>
    </section>
  );
}
