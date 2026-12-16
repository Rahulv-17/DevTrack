import { useState } from 'react';
import { Link } from 'react-router-dom';

// Reusable project form used by both Create and Edit pages.
function ProjectForm({ initialValues, submitLabel, onSubmit }) {
  const [form, setForm] = useState({
    name: '',
    description: '',
    startDate: '',
    deadline: '',
    status: 'not-started',
    ...initialValues,
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = form.name.trim();
    if (!name) return setError('Please add a project name');
    if (name.length > 100) return setError('Project name must be at most 100 characters');
    if (form.description.length > 2000) {
      return setError('Description must be at most 2000 characters');
    }
    if (form.startDate && form.deadline && form.deadline < form.startDate) {
      return setError('Deadline must be on or after the start date');
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name,
        description: form.description.trim(),
        startDate: form.startDate || null,
        deadline: form.deadline || null,
        status: form.status,
      });
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const labelClass = 'mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400';

  return (
    <div>
      {error && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300"
        >
          {error}
        </p>
      )}

      <form className="space-y-4" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="name" className={labelClass}>
            Name *
          </label>
          <input
            id="name"
            name="name"
            type="text"
            maxLength={100}
            placeholder="e.g. Cloud API Refactor"
            value={form.name}
            onChange={handleChange}
            className="input-obsidian"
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
            maxLength={2000}
            placeholder="What is this project about?"
            value={form.description}
            onChange={handleChange}
            className="input-obsidian"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="startDate" className={labelClass}>
              Start date
            </label>
            <input
              id="startDate"
              name="startDate"
              type="date"
              value={form.startDate}
              onChange={handleChange}
              className="input-obsidian font-mono text-xs"
            />
          </div>
          <div>
            <label htmlFor="deadline" className={labelClass}>
              Deadline
            </label>
            <input
              id="deadline"
              name="deadline"
              type="date"
              value={form.deadline}
              onChange={handleChange}
              className="input-obsidian font-mono text-xs"
            />
          </div>
        </div>

        <div>
          <label htmlFor="status" className={labelClass}>
            Status
          </label>
          <select
            id="status"
            name="status"
            value={form.status}
            onChange={handleChange}
            className="input-obsidian"
          >
            <option value="not-started">Not started</option>
            <option value="in-progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button type="submit" disabled={submitting} className="btn-primary">
            {submitting ? 'Saving…' : submitLabel}
          </button>
          <Link to="/projects" className="btn-secondary">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}

export default ProjectForm;
