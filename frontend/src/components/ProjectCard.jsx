import { useState } from 'react';
import { Link } from 'react-router-dom';

const formatDate = (value) => (value ? value.slice(0, 10) : '—');

const STATUS_STYLES = {
  'not-started': 'border-white/10 bg-white/[0.06] text-slate-300',
  'in-progress': 'border-teal-400/25 bg-teal-500/15 text-teal-300',
  completed: 'border-emerald-400/25 bg-emerald-500/15 text-emerald-300',
};

const STATUS_LABELS = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  completed: 'Completed',
};

// Obsidian bento project card.
function ProjectCard({ project, onDelete }) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    if (deleting) return;
    if (
      window.confirm(
        `Delete "${project.name}"? Its tasks will also be deleted. This cannot be undone.`
      )
    ) {
      setDeleting(true);
      try {
        await onDelete(project._id);
      } finally {
        setDeleting(false);
      }
    }
  };

  return (
    <div className="bento-card-hover flex flex-col justify-between p-6">
      <div>
        <div className="flex items-start justify-between gap-4">
          <h2 className="font-display text-xl font-semibold text-white">
            {project.name}
          </h2>
          <span
            className={`shrink-0 rounded-full border px-3 py-1 text-xs font-medium ${STATUS_STYLES[project.status] || STATUS_STYLES['not-started']}`}
          >
            {STATUS_LABELS[project.status] || project.status}
          </span>
        </div>

        {project.description && (
          <p className="mt-2.5 line-clamp-2 text-sm leading-relaxed text-slate-400">
            {project.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-3 font-mono text-xs text-slate-400">
          <span className="rounded-lg border border-white/[0.06] bg-[#090b11] px-2.5 py-1">
            Start: {formatDate(project.startDate)}
          </span>
          <span className="rounded-lg border border-white/[0.06] bg-[#090b11] px-2.5 py-1">
            Deadline: {formatDate(project.deadline)}
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-white/[0.06] pt-4 text-xs font-medium">
        <Link
          to={`/projects/${project._id}/edit`}
          className="text-teal-300 transition-colors hover:text-teal-200"
        >
          Edit
        </Link>
        <Link
          to={`/tasks?project=${project._id}`}
          className="text-slate-300 transition-colors hover:text-white"
        >
          View Tasks
        </Link>
        <Link
          to={`/board?project=${project._id}`}
          className="text-slate-300 transition-colors hover:text-white"
        >
          View Board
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

export default ProjectCard;
