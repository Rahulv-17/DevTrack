import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axiosInstance';
import StatCard from '../components/StatCard';

// "3h ago" style relative time, tiny local helper (no dependency).
function timeAgo(iso) {
  if (!iso) return '';
  const seconds = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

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

// Dashboard: live MongoDB stats from GET /api/dashboard.
// Loading, error (with working Retry) and empty states included.
function Dashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data: stats } = await api.get('/dashboard');
      setData(stats);
    } catch {
      setError('Failed to load your dashboard. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = data
    ? [
        { label: 'Total Projects', value: data.totalProjects },
        { label: 'Total Tasks', value: data.totalTasks, accent: 'text-sky-400' },
        { label: 'Pending Tasks', value: data.pendingTasks, accent: 'text-amber-400' },
        { label: 'Completed Tasks', value: data.completedTasks, accent: 'text-emerald-400' },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Dashboard</h1>
          <p className="mt-1 text-slate-400">
            Welcome back, {user?.name}. Here's your work at a glance.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/projects/new"
            className="rounded-lg bg-slate-800 px-4 py-2 text-sm font-medium text-slate-100 transition-colors hover:bg-slate-700"
          >
            + New Project
          </Link>
          <Link
            to="/tasks/new"
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            + New Task
          </Link>
          <Link
            to="/board"
            className="rounded-lg border border-slate-700 px-4 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800"
          >
            Open Board
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3">
          <p className="text-sm text-red-300">{error}</p>
          <button
            type="button"
            onClick={loadDashboard}
            className="rounded-md bg-red-500/20 px-3 py-1.5 text-sm font-medium text-red-200 transition-colors hover:bg-red-500/30"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-32 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
              />
            ))}
          </div>
          <div className="mt-8 h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" />
        </div>
      ) : data ? (
        <>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => (
              <StatCard key={stat.label} {...stat} />
            ))}
          </div>

          <section className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-semibold text-white">Recent Tasks</h2>
              <Link to="/tasks" className="text-sm text-indigo-400 hover:text-indigo-300">
                View all tasks
              </Link>
            </div>

            {data.recentTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 p-10 text-center">
                <p className="text-slate-400">
                  No tasks yet. Create your first task to see it here.
                </p>
                <Link
                  to="/tasks/new"
                  className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
                >
                  + New Task
                </Link>
              </div>
            ) : (
              <ul className="divide-y divide-slate-800 rounded-2xl border border-slate-800 bg-slate-900">
                {data.recentTasks.map((task) => (
                  <li key={task._id} className="flex items-center gap-4 px-5 py-4">
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/tasks/${task._id}/edit`}
                        className="block truncate font-medium text-slate-100 hover:text-white"
                      >
                        {task.title}
                      </Link>
                      <p className="mt-0.5 text-sm text-slate-500">
                        {task.project?.name || 'No project'} · {timeAgo(task.createdAt)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${PRIORITY_STYLES[task.priority] || PRIORITY_STYLES.medium}`}
                    >
                      {task.priority}
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[task.status] || STATUS_STYLES.todo}`}
                    >
                      {STATUS_LABELS[task.status] || task.status}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}

export default Dashboard;
