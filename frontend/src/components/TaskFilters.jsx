// Search + filter controls for the tasks list. Fully controlled:
// the parent owns the filter state and refetches with query params.
function TaskFilters({ filters, onChange, onReset, projects }) {
  const handleChange = (e) => {
    onChange({ ...filters, [e.target.name]: e.target.value });
  };

  const hasFilters = Boolean(
    filters.search || filters.project || filters.status || filters.priority
  );

  const selectClass =
    'rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500';

  return (
    <div className="mb-6 flex flex-col gap-3 md:flex-row">
      <input
        type="search"
        name="search"
        placeholder="Search tasks…"
        value={filters.search}
        onChange={handleChange}
        className={`${selectClass} flex-1`}
        aria-label="Search tasks"
      />

      <select
        name="project"
        value={filters.project}
        onChange={handleChange}
        className={selectClass}
        aria-label="Filter by project"
      >
        <option value="">All projects</option>
        {projects.map((project) => (
          <option key={project._id} value={project._id}>
            {project.name}
          </option>
        ))}
      </select>

      <select
        name="status"
        value={filters.status}
        onChange={handleChange}
        className={selectClass}
        aria-label="Filter by status"
      >
        <option value="">All statuses</option>
        <option value="todo">To Do</option>
        <option value="in-progress">In Progress</option>
        <option value="completed">Completed</option>
      </select>

      <select
        name="priority"
        value={filters.priority}
        onChange={handleChange}
        className={selectClass}
        aria-label="Filter by priority"
      >
        <option value="">All priorities</option>
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>

      {hasFilters && (
        <button
          type="button"
          onClick={onReset}
          className="rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white"
        >
          Clear
        </button>
      )}
    </div>
  );
}

export default TaskFilters;
