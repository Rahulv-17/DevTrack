import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import KanbanColumn from '../components/KanbanColumn';
import { IconPlus } from '../components/Icons';

const COLUMNS = [
  { status: 'todo', title: 'To Do' },
  { status: 'in-progress', title: 'In Progress' },
  { status: 'completed', title: 'Completed' },
];

// Kanban board synced to MongoDB via PATCH /api/tasks/:id/status.
function Board() {
  const [searchParams] = useSearchParams();
  const projectParam = searchParams.get('project') || '';

  const [tasks, setTasks] = useState(null);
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
        // Non-fatal: the filter dropdown stays empty.
      }
    }
    loadProjects();
  }, []);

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
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-teal-400">
            Workflow
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-white">
            Kanban Board
          </h1>
          <p className="mt-1 text-xs text-slate-400">
            Drag cards between columns or use the arrow buttons to update status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={projectFilter}
            onChange={(e) => setProjectFilter(e.target.value)}
            className="rounded-xl border border-white/10 bg-[#0b0e14] px-3.5 py-2.5 text-sm text-slate-200 focus:border-teal-400/50 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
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
            className="btn-primary"
          >
            <IconPlus className="h-4 w-4" />
            New Task
          </Link>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
          <p className="text-sm text-rose-300">{error}</p>
          <button
            type="button"
            onClick={loadBoard}
            className="rounded-xl border border-rose-400/30 bg-rose-500/20 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
          >
            Retry
          </button>
        </div>
      )}

      {tasks === null ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-64 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17]"
            />
          ))}
        </div>
      ) : tasks.length === 0 ? (
        <div className="bento-card border-dashed p-12 text-center">
          <p className="text-sm text-slate-400">
            {projectFilter
              ? 'No tasks in this project yet.'
              : "You don't have any tasks yet. Create one to get the board moving."}
          </p>
          <Link
            to={`/tasks/new${projectFilter ? `?project=${projectFilter}` : ''}`}
            className="btn-primary mt-4"
          >
            <IconPlus className="h-4 w-4" />
            New Task
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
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
