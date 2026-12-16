import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import TaskCard from '../components/TaskCard';
import TaskFilters from '../components/TaskFilters';
import { IconKanban, IconPlus } from '../components/Icons';

// The current user's task list with search and filters.
// Supports ?project=<id> and ?search=<query> in the URL.
function Tasks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const projectParam = searchParams.get('project') || '';
  const searchParam = searchParams.get('search') || '';

  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);
  const [filters, setFilters] = useState({
    search: searchParam,
    project: projectParam,
    status: '',
    priority: '',
  });

  useEffect(() => {
    setFilters((prev) => {
      if (prev.project === projectParam && prev.search === searchParam) return prev;
      return { ...prev, project: projectParam, search: searchParam };
    });
  }, [projectParam, searchParam]);

  useEffect(() => {
    async function loadProjects() {
      try {
        const { data } = await api.get('/projects');
        setProjects(data);
      } catch {
        // Non-fatal: the dropdown just stays empty.
      }
    }
    loadProjects();
  }, []);

  useEffect(() => {
    let cancelled = false;

    async function loadTasks() {
      setLoading(true);
      try {
        const params = {};
        if (filters.search.trim()) params.search = filters.search.trim();
        if (filters.project) params.project = filters.project;
        if (filters.status) params.status = filters.status;
        if (filters.priority) params.priority = filters.priority;

        const { data } = await api.get('/tasks', { params });
        if (!cancelled) {
          setTasks(data);
          setError('');
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.status === 404
              ? 'Selected project was not found.'
              : 'Failed to load tasks. Please try again.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = setTimeout(loadTasks, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters, reloadTick]);

  const handleResetFilters = useCallback(() => {
    setFilters({ search: '', project: '', status: '', priority: '' });
    if (projectParam || searchParam) setSearchParams({});
  }, [projectParam, searchParam, setSearchParams]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch {
      setError('Failed to delete the task. Please try again.');
    }
  };

  const hasFilters = Boolean(
    filters.search.trim() || filters.project || filters.status || filters.priority
  );

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-teal-400">
            Execution
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Tasks
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/board" className="btn-secondary">
            <IconKanban className="h-4 w-4 text-teal-300" />
            Open Board
          </Link>
          <Link
            to={`/tasks/new${filters.project ? `?project=${filters.project}` : ''}`}
            className="btn-primary"
          >
            <IconPlus className="h-4 w-4" />
            New Task
          </Link>
        </div>
      </div>

      <TaskFilters
        filters={filters}
        onChange={setFilters}
        onReset={handleResetFilters}
        projects={projects}
      />

      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
          <p className="text-sm text-rose-300">{error}</p>
          <button
            type="button"
            onClick={() => setReloadTick((n) => n + 1)}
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
              className="h-40 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17]"
            />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="bento-card border-dashed p-12 text-center">
          <p className="mb-4 text-sm text-slate-400">
            {hasFilters
              ? 'No tasks match your search/filters.'
              : "You don't have any tasks yet."}
          </p>
          {hasFilters ? (
            <button type="button" onClick={handleResetFilters} className="btn-secondary">
              Clear filters
            </button>
          ) : (
            <Link to="/tasks/new" className="btn-primary">
              <IconPlus className="h-4 w-4" />
              Create your first task
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Tasks;
