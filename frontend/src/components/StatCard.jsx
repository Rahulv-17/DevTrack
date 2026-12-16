// Reusable bento stat card with tabular display numbers.
function StatCard({ label, value, hint, accent = 'text-teal-300' }) {
  return (
    <div className="bento-card p-5">
      <p className="font-mono text-xs uppercase tracking-wider text-slate-400">{label}</p>
      <p className={`mt-2 font-display text-3xl font-bold tabular-nums tracking-tight ${accent}`}>
        {value}
      </p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export default StatCard;
