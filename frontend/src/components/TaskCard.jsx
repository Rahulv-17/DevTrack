import { useState } from 'react';
import { Link } from 'react-router-dom';

const formatDate = (value) => (value ? value.slice(0, 10) : '—');

const STATUS_STYLES = {
  todo: 'border-teal-400/25 bg-teal-500/15 text-teal-300',
  'in-progress': 'border-lime-400/25 bg-lime-500/15 text-lime-300',
  completed: 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300',
};

const STATUS_LABELS = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  completed: 'Completed',
};

const PRIORITY_STYLES = {
  low: 'border-emerald-400/20 bg-emerald-500/10 text-emerald-300',
  medium: 'border-amber-400/20 bg-amber-500/10 text-amber-300',
  high: 'border-rose-400/25 bg-rose-500/15 text-rose-300',
};

function TaskCard({ task, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (window.confirm(`Delete "${task.title}"? This cannot be undone.`)) {
      setDeleting(true);
      try {
        await onDelete(task._id);
      } finally {
        setDeleting(false);
      }
    }
  };

  const isOverdue =
    task.dueDate &&
    task.status !== 'completed' &&
    new Date(task.dueDate) < new Date(new Date().toDateString());

  return (
    <div className="bento-card-hover flex flex-col justify-between p-5">
      <div>
        <div className="flex items-start justify-between gap-3">
          <h3 className="font-display text-lg font-semibold text-white">
            {task.title}
          </h3>
          <div className="flex shrink-0 gap-1.5">
            <span
              className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] capitalize ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}
            >
              {task.priority}
            </span>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${STATUS_STYLES[task.status] || STATUS_STYLES.todo}`}
            >
              {STATUS_LABELS[task.status] || task.status}
            </span>
          </div>
        </div>

        {task.description && (
          <p className="mt-2 line-clamp-2 text-sm text-slate-400">{task.description}</p>
        )}

        <div className="mt-4 flex flex-wrap gap-2.5 font-mono text-xs text-slate-400">
          <span className="rounded-lg border border-white/[0.06] bg-[#090b11] px-2.5 py-1">
            {task.project?.name || 'No project'}
          </span>
          <span
            className={`rounded-lg border px-2.5 py-1 ${
              isOverdue
                ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                : 'border-white/[0.06] bg-[#090b11]'
            }`}
          >
            Due: {formatDate(task.dueDate)}
            {isOverdue ? ' (overdue)' : ''}
          </span>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-4 border-t border-white/[0.06] pt-3.5 text-xs font-medium">
        <Link
          to={`/tasks/${task._id}/edit`}
          className="text-teal-300 transition-colors hover:text-teal-200"
        >
          Edit
        </Link>
        <button
          type="button"
          disabled={deleting}
          onClick={handleDelete}
          className="ml-auto text-rose-400 transition-colors hover:text-rose-300 disabled:opacity-50"
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  );
}

export default TaskCard;
