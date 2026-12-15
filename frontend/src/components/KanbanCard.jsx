import { Link } from 'react-router-dom';

// Formats an ISO date string as yyyy-mm-dd, or '—' when absent.
const formatDate = (value) => (value ? value.slice(0, 10) : '—');

const PRIORITY_STYLES = {
  low: 'bg-emerald-500/20 text-emerald-300',
  medium: 'bg-amber-500/20 text-amber-300',
  high: 'bg-red-500/20 text-red-300',
};

// Column order, used to compute the move buttons.
const COLUMN_ORDER = ['todo', 'in-progress', 'completed'];

// One draggable task card on the board.
// Move buttons (←/→) change status without dragging — the reliable,
// keyboard-accessible path; dragging is a progressive enhancement.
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

  const moveButtons = [
    prevStatus && (
      <button
        key="prev"
        type="button"
        onClick={() => onMove(task, prevStatus)}
        className="rounded-md bg-slate-800 px-2 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
        aria-label={`Move "${task.title}" back`}
      >
        ←
      </button>
    ),
    nextStatus && (
      <button
        key="next"
        type="button"
        onClick={() => onMove(task, nextStatus)}
        className="rounded-md bg-slate-800 px-2 py-1 text-xs font-medium text-slate-200 transition-colors hover:bg-slate-700"
        aria-label={`Move "${task.title}" forward`}
      >
        →
      </button>
    ),
  ].filter(Boolean);

  return (
    <div
      draggable
      onDragStart={(e) => onDragStart(e, task._id)}
      className="cursor-grab rounded-xl border border-slate-700/70 bg-slate-800/80 p-4 shadow-sm transition-colors hover:border-slate-600 active:cursor-grabbing"
    >
      <div className="flex items-start justify-between gap-3">
        <h4 className="font-medium text-slate-100">{task.title}</h4>
        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}
        >
          {task.priority}
        </span>
      </div>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-sm text-slate-400">{task.description}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
        <span>{task.project?.name || 'No project'}</span>
        <span className={isOverdue ? 'font-medium text-red-400' : ''}>
          Due {formatDate(task.dueDate)}
          {isOverdue ? ' (overdue)' : ''}
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {moveButtons}
          <Link
            to={`/tasks/${task._id}/edit`}
            className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
          >
            Edit
          </Link>
          <button
            type="button"
            onClick={handleDelete}
            className="text-xs font-medium text-red-400 hover:text-red-300"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

export default KanbanCard;
