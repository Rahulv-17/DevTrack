import { IconSearch } from './Icons';

// Search + filter controls for the tasks list.
function TaskFilters({ filters, onChange, onReset, projects }) {
  const handleChange = (e) => {
    onChange({ ...filters, [e.target.name]: e.target.value });
  };

  const hasFilters = Boolean(
    filters.search || filters.project || filters.status || filters.priority
  );

  const selectClass =
    'rounded-xl border border-white/10 bg-[#0b0e14] px-3.5 py-2.5 text-sm text-slate-200 focus:border-teal-400/50 focus:outline-none focus:ring-2 focus:ring-teal-500/20';

  return (
    <div className="bento-card mb-6 flex flex-col gap-3 p-3.5 md:flex-row">
      <div className="relative flex-1">
        <IconSearch className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          name="search"
          placeholder="Search tasks by title or description…"
          value={filters.search}
          onChange={handleChange}
          className={`${selectClass} w-full pl-10`}
          aria-label="Search tasks"
        />
      </div>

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
        <button type="button" onClick={onReset} className="btn-secondary">
          Clear
        </button>
      )}
    </div>
  );
}

export default TaskFilters;
