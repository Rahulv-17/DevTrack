import KanbanCard from './KanbanCard';

const COLUMN_ACCENTS = {
  todo: { dot: 'bg-teal-400', title: 'text-teal-200' },
  'in-progress': { dot: 'bg-lime-400', title: 'text-lime-200' },
  completed: { dot: 'bg-emerald-400', title: 'text-emerald-200' },
};

// One obsidian Kanban column with drag-and-drop highlight.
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
  const accent = COLUMN_ACCENTS[status] || COLUMN_ACCENTS.todo;

  return (
    <section
      onDragOver={(e) => onDragOver(e, status)}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) {
          onDragLeave();
        }
      }}
      onDrop={(e) => onDrop(e, status)}
      className={`flex min-h-[260px] flex-col rounded-2xl border p-3.5 transition-all ${
        isDragOver
          ? 'border-teal-400/50 bg-teal-500/10 shadow-glow'
          : 'border-white/[0.07] bg-[#0c0f17]/90'
      }`}
    >
      <header className="mb-3.5 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${accent.dot}`} />
          <h3 className={`font-display text-sm font-semibold tracking-wide ${accent.title}`}>
            {title}
          </h3>
        </div>
        <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 font-mono text-xs text-slate-300">
          {tasks.length}
        </span>
      </header>

      <div className="flex flex-1 flex-col gap-3">
        {tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-white/10 px-3 py-8 text-center text-xs text-slate-500">
            Drop tasks here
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
