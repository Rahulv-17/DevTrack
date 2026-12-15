import { Link } from 'react-router-dom';

// Formats an ISO date string as yyyy-mm-dd, or '—' when absent.
const formatDate = (value) => (value ? value.slice(0, 10) : '—');

const STATUS_STYLES = {
  todo: 'bg-slate-700/60 text-slate-200',
  'in-progress': 'bg-blue-500/20 text-blue-300',
  completed: 'bg-emerald-500/20 text-emerald-300',
};

const STATUS_LABELS = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  completed: 'Completed',
};

const PRIORITY_STYLES = {
  low: 'bg-emerald-500/20 text-emerald-300',
  medium: 'bg-amber-500/20 text-amber-300',
  high: 'bg-red-500/20 text-red-300',
};

// One task on the list page: details, pills, Edit link, Delete button.
function TaskCard({ task, onDelete }) {
  const handleDelete = () => {
    if (window.confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      onDelete(task._id);
    }
  };

  // Overdue = due date in the past and not completed yet.
  const isOverdue =
    task.dueDate &&
    task.status !== 'completed' &&
    new Date(task.dueDate) < new Date(new Date().toDateString());

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-lg font-semibold text-white">{task.title}</h3>
        <div className="flex shrink-0 gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}
          >
            {task.priority}
          </span>
          <span
            className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[task.status] || STATUS_STYLES.todo}`}
          >
            {STATUS_LABELS[task.status] || task.status}
          </span>
        </div>
      </div>

      {task.description && <p className="mt-2 text-slate-400">{task.description}</p>}

      <div className="mt-3 space-x-4 text-sm text-slate-500">
        <span>Project: {task.project?.name || '—'}</span>
        <span className={isOverdue ? 'font-medium text-red-400' : ''}>
          Due: {formatDate(task.dueDate)}
          {isOverdue ? ' (overdue)' : ''}
        </span>
      </div>

      <div className="mt-4 flex gap-4">
        <Link to={`/tasks/${task._id}/edit`} className="text-sm text-indigo-400 hover:text-indigo-300">
          Edit
        </Link>
        <button
          type="button"
          onClick={handleDelete}
          className="text-sm text-red-400 hover:text-red-300"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

export default TaskCard;
