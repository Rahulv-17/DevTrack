import { useState } from 'react';
import { Link } from 'react-router-dom';

// Formats an ISO date string as yyyy-mm-dd, or '—' when absent.
const formatDate = (value) => (value ? value.slice(0, 10) : '—');

const STATUS_STYLES = {
  'not-started': 'bg-slate-700/60 text-slate-200',
  'in-progress': 'bg-blue-500/20 text-blue-300',
  completed: 'bg-emerald-500/20 text-emerald-300',
};

const STATUS_LABELS = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  completed: 'Completed',
};

// One project on the list page: details, Edit/View links, Delete button.
function ProjectCard({ project, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (window.confirm(`Delete "${project.name}"? Its tasks will also be deleted. This cannot be undone.`)) {
      setDeleting(true);
      try {
        await onDelete(project._id);
      } finally {
        setDeleting(false);
      }
    }
  };

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl font-semibold text-white">{project.name}</h2>
        <span
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[project.status] || STATUS_STYLES['not-started']}`}
        >
          {STATUS_LABELS[project.status] || project.status}
        </span>
      </div>

      {project.description && (
        <p className="mt-2 text-slate-400">{project.description}</p>
      )}

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
        <span>Start: {formatDate(project.startDate)}</span>
        <span>Deadline: {formatDate(project.deadline)}</span>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <Link
          to={`/projects/${project._id}/edit`}
          className="text-sm text-indigo-400 hover:text-indigo-300"
        >
          Edit
        </Link>
        <Link
          to={`/tasks?project=${project._id}`}
          className="text-sm text-slate-300 hover:text-white"
        >
          View Tasks
        </Link>
        <Link
          to={`/board?project=${project._id}`}
          className="text-sm text-slate-300 hover:text-white"
        >
          View Board
        </Link>
        <button
          type="button"
          disabled={deleting}
          onClick={handleDelete}
          className="text-sm text-red-400 hover:text-red-300 disabled:opacity-50"
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </button>
      </div>
    </div>
  );
}

export default ProjectCard;
