import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosInstance';
import ProjectCard from '../components/ProjectCard';
import { IconPlus } from '../components/Icons';

// The current user's project list with status filter tabs.
function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get('/projects');
      setProjects(data);
    } catch {
      setError('Failed to load projects. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/projects/${id}`);
      setProjects((prev) => prev.filter((p) => p._id !== id));
    } catch {
      setError('Failed to delete the project. Please try again.');
    }
  };

  const visibleProjects =
    statusFilter === 'all'
      ? projects
      : projects.filter((p) => p.status === statusFilter);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-teal-400">
            Portfolio
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Projects
          </h1>
        </div>
        <Link to="/projects/new" className="btn-primary">
          <IconPlus className="h-4 w-4" />
          New Project
        </Link>
      </div>

      {/* Status filter pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {[
          { key: 'all', label: `All (${projects.length})` },
          {
            key: 'not-started',
            label: `Not started (${projects.filter((p) => p.status === 'not-started').length})`,
          },
          {
            key: 'in-progress',
            label: `In progress (${projects.filter((p) => p.status === 'in-progress').length})`,
          },
          {
            key: 'completed',
            label: `Completed (${projects.filter((p) => p.status === 'completed').length})`,
          },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setStatusFilter(tab.key)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              statusFilter === tab.key
                ? 'border border-teal-400/30 bg-teal-500/15 text-teal-200'
                : 'border border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
          <p className="text-sm text-rose-300">{error}</p>
          <button
            type="button"
            onClick={loadProjects}
            className="rounded-xl border border-rose-400/30 bg-rose-500/20 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-44 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17]"
            />
          ))}
        </div>
      ) : visibleProjects.length === 0 ? (
        <div className="bento-card border-dashed p-12 text-center">
          <p className="mb-4 text-sm text-slate-400">
            {projects.length === 0
              ? "You don't have any projects yet."
              : 'No projects match this status.'}
          </p>
          {projects.length === 0 ? (
            <Link to="/projects/new" className="btn-primary">
              <IconPlus className="h-4 w-4" />
              Create your first project
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="btn-secondary"
            >
              Show all projects
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {visibleProjects.map((project) => (
            <ProjectCard key={project._id} project={project} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Projects;
