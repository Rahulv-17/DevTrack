// Reusable dashboard stat card: label, big value, small accent hint.
function StatCard({ label, value, accent = 'text-indigo-400' }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <p className="text-sm font-medium text-slate-400">{label}</p>
      <p className={`mt-2 text-4xl font-bold tracking-tight ${accent}`}>{value}</p>
    </div>
  );
}

export default StatCard;
