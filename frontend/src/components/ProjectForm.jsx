import { useState } from 'react';

// Reusable project form used by both the create and edit pages.
// Props:
//   initialValues - { name, description, startDate, deadline, status }
//                   (dates as 'yyyy-mm-dd' strings for the inputs)
//   submitLabel   - text for the submit button
//   onSubmit      - async (values) => void; throws on failure
// Server errors thrown by onSubmit are shown above the form.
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

    // Client-side checks first; the server validates again.
    if (!form.name.trim()) return setError('Please add a project name');
    if (form.startDate && form.deadline && form.deadline < form.startDate) {
      return setError('Deadline must be on or after the start date');
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: form.name.trim(),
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

  const inputClass =
    'w-full rounded-lg border border-slate-700 bg-slate-800 px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500';
  const labelClass = 'mb-1 block text-sm font-medium text-slate-300';

  return (
    <div>
      {error && (
        <p className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300">{error}</p>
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
            placeholder="Enter project name"
            value={form.name}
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
            placeholder="What is this project about?"
            value={form.description}
            onChange={handleChange}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
              className={inputClass}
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
              className={inputClass}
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
            className={inputClass}
          >
            <option value="not-started">Not started</option>
            <option value="in-progress">In progress</option>
            <option value="completed">Completed</option>
          </select>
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

export default ProjectForm;
