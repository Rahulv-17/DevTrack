import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import KanbanColumn from '../components/KanbanColumn';

const COLUMNS = [
  { status: 'todo', title: 'To Do' },
  { status: 'in-progress', title: 'In Progress' },
  { status: 'completed', title: 'Completed' },
];

// Kanban board. Tasks come from GET /api/tasks (populated project);
// moves go through PATCH /api/tasks/:id/status so MongoDB is always
// the source of truth. Moves are applied optimistically and reverted
// per-task if the save fails.
function Board() {
  const [searchParams] = useSearchParams();
  const projectParam = searchParams.get('project') || '';

  const [tasks, setTasks] = useState(null); // null = not loaded yet
  const [projects, setProjects] = useState([]);
  const [projectFilter, setProjectFilter] = useState(projectParam);
  const [error, setError] = useState('');
  const [draggedId, setDraggedId] = useState(null);
  const [dragOverStatus, setDragOverStatus] = useState(null);
  const taskSaveSeq = useRef(new Map());

  useEffect(() => {
    setProjectFilter((prev) => (prev === projectParam ? prev : projectParam));
  }, [projectParam]);

  const loadBoard = useCallback(async () => {
    setError('');
    try {
      const params = projectFilter ? { project: projectFilter } : {};
      const { data } = await api.get('/tasks', { params });
      setTasks(data);
    } catch (err) {
      setTasks((prev) => prev ?? []);
      setError(
        err.response?.status === 404
          ? 'Selected project was not found.'
          : 'Failed to load the board. Please try again.'
      );
    }
  }, [projectFilter]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  useEffect(() => {
    async function loadProjects() {
      try {
        const { data } = await api.get('/projects');
        setProjects(data);
      } catch {
        // Non-fatal: the filter dropdown just stays empty.
      }
    }
    loadProjects();
  }, []);

  // Optimistic status move per task: update the UI immediately, persist to
  // MongoDB, and revert only that task to its prior status if the request fails.
  const moveTask = useCallback(
    async (taskId, newStatus) => {
      const current = tasks?.find((t) => t._id === taskId);
      if (!current || current.status === newStatus) return;

      const previousStatus = current.status;
      const seq = (taskSaveSeq.current.get(taskId) || 0) + 1;
      taskSaveSeq.current.set(taskId, seq);

      setTasks((prev) =>
        prev.map((t) => (t._id === taskId ? { ...t, status: newStatus } : t))
      );

      try {
        await api.patch(`/tasks/${taskId}/status`, { status: newStatus });
        if (taskSaveSeq.current.get(taskId) !== seq) return;
        setError('');
      } catch {
        if (taskSaveSeq.current.get(taskId) !== seq) return;
        setTasks((prev) =>
          prev.map((t) =>
            t._id === taskId ? { ...t, status: previousStatus } : t
          )
        );
        setError('Failed to save the task move. Please try again.');
      }
    },
    [tasks]
  );

  const handleMove = (task, newStatus) => moveTask(task._id, newStatus);

  const handleDelete = async (id) => {
    const snapshot = tasks;
    setTasks((prev) => prev.filter((t) => t._id !== id));
    try {
      await api.delete(`/tasks/${id}`);
      setError('');
    } catch {
      setTasks(snapshot);
      setError('Failed to delete the task. Please try again.');
    }
  };

  // --- Native HTML5 drag-and-drop ---
  const handleDragStart = (e, taskId) => {
    setDraggedId(taskId);
    e.dataTransfer.setData('text/plain', taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e, status) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverStatus(status);
  };

  const handleDrop = (e, status) => {
    e.preventDefault();
    setDragOverStatus(null);
    const taskId = e.dataTransfer.getData('text/plain') || draggedId;
    setDraggedId(null);
    if (taskId) moveTask(taskId, status);
  };

  const handleDragLeave = () => setDragOverStatus(null);

  const tasksByStatus = (status) =>
    (tasks || []).filter((t) => t.status === status);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Board</h1>
          <p className="mt-1 text-sm text-slate-400">
            Drag cards between columns, or use the arrow buttons on each card.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            aria-label="Filter board by project"
          >
            <option value="">All projects</option>
            {projects.map((project) => (
              <option key={project._id} value={project._id}>
                {project.name}
              </option>
            ))}
          </select>
          <Link
            to={`/tasks/new${projectFilter ? `?project=${projectFilter}` : ''}`}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            + New Task
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center justify-between rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3">
          <p className="text-sm text-red-300">{error}</p>
          <button
            type="button"
            onClick={loadBoard}
            className="rounded-md bg-red-500/20 px-3 py-1.5 text-sm font-medium text-red-200 transition-colors hover:bg-red-500/30"
          >
            Retry
          </button>
        </div>
      )}

      {tasks === null ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-slate-800 bg-slate-900"
            />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/60 p-12 text-center">
          <p className="text-slate-400">
            {projectFilter
              ? 'No tasks in this project yet.'
              : "You don't have any tasks yet. Create one to get the board moving."}
          </p>
          <Link
            to={`/tasks/new${projectFilter ? `?project=${projectFilter}` : ''}`}
            className="mt-4 inline-block rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-indigo-500"
          >
            + New Task
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {COLUMNS.map((col) => (
            <KanbanColumn
              key={col.status}
              title={col.title}
              status={col.status}
              tasks={tasksByStatus(col.status)}
              isDragOver={dragOverStatus === col.status}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              onMove={handleMove}
              onDelete={handleDelete}
              onDragStart={handleDragStart}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default Board;
