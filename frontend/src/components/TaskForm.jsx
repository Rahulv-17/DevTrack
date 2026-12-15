import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosInstance';

// Reusable task form used by both the create and edit pages.
// Props:
//   initialValues - { title, description, project, status, priority, dueDate }
//                   (dueDate as a 'yyyy-mm-dd' string for the input)
//   submitLabel   - text for the submit button
//   onSubmit      - async (values) => void; throws on failure
// Server errors thrown by onSubmit are shown above the form.
function TaskForm({ initialValues, submitLabel, onSubmit }) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    project: '',
    status: 'todo',
    priority: 'medium',
    dueDate: '',
    ...initialValues,
  });
  const [projects, setProjects] = useState([]);
  const [projectsError, setProjectsError] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // The project dropdown lists only the current user's projects
  // (the API returns just theirs).
  useEffect(() => {
    async function loadProjects() {
      try {
        const { data } = await api.get('/projects');
        setProjects(data);
      } catch {
        setProjectsError('Failed to load your projects. Please try again.');
      }
    }
    loadProjects();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Client-side checks first; the server validates again.
    if (!form.title.trim()) return setError('Please add a task title');
    if (!form.project) return setError('Please choose a project');

    setSubmitting(true);
    try {
      await onSubmit({
        title: form.title.trim(),
        description: form.description.trim(),
        project: form.project,
        status: form.status,
        priority: form.priority,
        dueDate: form.dueDate || null,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const labelClass = 'mb-1 block text-sm font-medium text-slate-300';
  const alertClass =
    'mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300';

  return (
    <div>
      {error && <p className={alertClass}>{error}</p>}
      {projectsError && <p className={alertClass}>{projectsError}</p>}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="title" className={labelClass}>
            Title *
          </label>
          <input
            id="title"
            name="title"
            type="text"
            placeholder="Enter task title"
            value={form.title}
            onChange={handleChange}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="description" className={labelClass}>
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows="3"
            placeholder="What needs to be done?"
            value={form.description}
            onChange={handleChange}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="project" className={labelClass}>
            Project *
          </label>
          {projects.length === 0 ? (
            <p className="text-sm text-slate-400">
              You don't have any projects yet.{' '}
              <Link to="/projects/new" className="text-indigo-400 hover:text-indigo-300">
                Create a project first
              </Link>
              .
            </p>
          ) : (
            <select
              id="project"
              name="project"
              value={form.project}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="" disabled>
                Choose a project
              </option>
              {projects.map((project) => (
                <option key={project._id} value={project._id}>
                  {project.name}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label htmlFor="status" className={labelClass}>
              Status
            </label>
            <select
              id="status"
              name="status"
              value={form.status}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="todo">To Do</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          <div>
            <label htmlFor="priority" className={labelClass}>
              Priority
            </label>
            <select
              id="priority"
              name="priority"
              value={form.priority}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div>
            <label htmlFor="dueDate" className={labelClass}>
              Due date
            </label>
            <input
              id="dueDate"
              name="dueDate"
              type="date"
              value={form.dueDate}
              onChange={handleChange}
              className={inputClass}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="rounded-lg bg-indigo-600 px-6 py-2 font-medium text-white transition-colors hover:bg-indigo-500 disabled:opacity-50"
        >
          {submitting ? 'Saving…' : submitLabel}
        </button>
      </form>
    </div>
  );
}

export default TaskForm;
