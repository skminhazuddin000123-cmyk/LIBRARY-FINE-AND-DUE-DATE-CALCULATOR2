interface Props {
  label: string;
  value: string | number;
  detail: string;
  icon: string;
}

export default function StatCard({ label, value, detail, icon }: Props) {
  return (
    <article className="stat-card">
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        <span className="stat-icon" aria-hidden="true">{icon}</span>
      </div>
      <strong className="stat-value">{value}</strong>
      <span className="stat-detail">{detail}</span>
    </article>
  );
}
