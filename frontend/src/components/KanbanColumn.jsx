import KanbanCard from './KanbanCard';

// One Kanban column: header with count, its cards, drop target highlight.
function KanbanColumn({
  title,
  status,
  tasks,
  isDragOver,
  onDragOver,
  onDragLeave,
  onDrop,
  onMove,
  onDelete,
  onDragStart,
}) {
  const accent =
    status === 'todo'
      ? 'text-slate-300'
      : status === 'in-progress'
        ? 'text-blue-300'
        : 'text-emerald-300';

  return (
    <section
      onDragOver={(e) => onDragOver(e, status)}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          onDragLeave();
        }
      }}
      onDrop={(e) => onDrop(e, status)}
      className={`flex min-h-[200px] flex-col rounded-2xl border p-3 transition-colors ${
        isDragOver
          ? 'border-indigo-500 bg-indigo-500/10'
          : 'border-slate-800 bg-slate-900/70'
      }`}
    >
      <header className="mb-3 flex items-center justify-between px-1">
        <h3 className={`text-sm font-semibold tracking-wide ${accent}`}>
          {title}
        </h3>
        <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-400">
          {tasks.length}
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-3">
        {tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-700 px-3 py-6 text-center text-sm text-slate-500">
            No tasks here yet
          </p>
        ) : (
          tasks.map((task) => (
            <KanbanCard
              key={task._id}
              task={task}
              onMove={onMove}
              onDelete={onDelete}
              onDragStart={onDragStart}
            />
          ))
        )}
      </div>
    </section>
  );
}

export default KanbanColumn;
