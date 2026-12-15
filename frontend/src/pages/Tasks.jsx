import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import TaskCard from '../components/TaskCard';
import TaskFilters from '../components/TaskFilters';

// The current user's task list with search and filters.
// Supports ?project=<id> in the URL (e.g. from a project card),
// which pre-fills the project filter.
function Tasks() {
  const [searchParams] = useSearchParams();
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    project: searchParams.get('project') || '',
    status: '',
    priority: '',
  });

  // Project options for the filter dropdown.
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

  // Refetch whenever filters change. The search term is debounced so
  // typing doesn't fire a request per keystroke.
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
      } catch {
        if (!cancelled) setError('Failed to load tasks. Please try again.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = setTimeout(loadTasks, 300);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [filters]);

  const handleDelete = async (id) => {
    try {
      await api.delete(`/tasks/${id}`);
      setTasks((prev) => prev.filter((t) => t._id !== id));
    } catch {
      setError('Failed to delete the task. Please try again.');
    }
  };

  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-3xl font-bold tracking-tight text-white">Tasks</h1>
        <div className="flex gap-3">
          <Link
            to="/board"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          >
            Open Board
          </Link>
          <Link
            to="/tasks/new"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            + New Task
          </Link>
        </div>
      </div>

      <TaskFilters filters={filters} onChange={setFilters} projects={projects} />

      {error && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300">{error}</p>
      )}

      {loading ? (
        <p className="text-slate-400">Loading tasks…</p>
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 p-10 text-center">
          <p className="mb-4 text-slate-400">
            {hasFilters
              ? 'No tasks match your search/filters.'
              : "You don't have any tasks yet."}
          </p>
          {!hasFilters && (
            <Link to="/tasks/new" className="text-indigo-400 hover:text-indigo-300">
              Create your first task
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {tasks.map((task) => (
            <TaskCard key={task._id} task={task} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}

export default Tasks;
