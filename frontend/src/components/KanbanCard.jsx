import { Link } from 'react-router-dom';

const formatDate = (value) => (value ? value.slice(0, 10) : '—');

const PRIORITY_STYLES = {
  low: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300',
  medium: 'border-amber-400/20 bg-amber-500/10 text-amber-300',
  high: 'border-rose-400/25 bg-rose-500/15 text-rose-300',
};

const COLUMN_ORDER = ['todo', 'in-progress', 'completed'];

// Draggable obsidian Kanban card with keyboard-accessible move buttons.
function KanbanCard({ task, onMove, onDelete, onDragStart }) {
  const index = COLUMN_ORDER.indexOf(task.status);
  const prevStatus = index > 0 ? COLUMN_ORDER[index - 1] : null;
  const nextStatus = index < COLUMN_ORDER.length - 1 ? COLUMN_ORDER[index + 1] : null;

  const isOverdue =
    task.dueDate &&
    task.status !== 'completed' &&
    new Date(task.dueDate) < new Date(new Date().toDateString());

  const handleDelete = () => {
    if (window.confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      onDelete(task._id);
    }
  };

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task._id)}
      className="cursor-grab rounded-xl border border-white/[0.08] bg-[#090c13] p-4 shadow-sm transition-all hover:border-teal-400/30 active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-2.5">
        <h4 className="font-display text-sm font-semibold text-white">
          {task.title}
        </h4>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 font-mono text-[10px] capitalize ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}
        >
          {task.priority}
        </span>
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-400">
          {task.description}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-500">
        <span className="text-slate-400">{task.project?.name || 'No project'}</span>
        <span className={isOverdue ? 'font-medium text-rose-300' : ''}>
          Due {formatDate(task.dueDate)}
          {isOverdue ? ' · overdue' : ''}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-white/[0.06] pt-2.5">
        <div className="flex items-center gap-1.5">
          {prevStatus && (
            <button
              type="button"
              onClick={() => onMove(task, prevStatus)}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-xs text-slate-200 transition-colors hover:border-teal-400/30 hover:text-teal-200"
              aria-label={`Move "${task.title}" back`}
            >
              ←
            </button>
          )}
          {nextStatus && (
            <button
              type="button"
              onClick={() => onMove(task, nextStatus)}
              className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-xs text-slate-200 transition-colors hover:border-teal-400/30 hover:text-teal-200"
              aria-label={`Move "${task.title}" forward`}
            >
              →
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-xs font-medium">
          <Link
            to={`/tasks/${task._id}/edit`}
            className="text-teal-300 hover:text-teal-200"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            className="text-rose-400 hover:text-rose-300"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default KanbanCard;
