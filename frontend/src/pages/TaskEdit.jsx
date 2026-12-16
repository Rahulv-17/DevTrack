import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import TaskForm from '../components/TaskForm';

// <input type="date"> needs yyyy-mm-dd; API dates are full ISO strings.
const toDateInputValue = (value) => (value ? value.slice(0, 10) : '');

// Edit-task page: loads the task, pre-fills the form, saves changes.
function TaskEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [initialValues, setInitialValues] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadTask() {
      try {
        const { data } = await api.get(`/tasks/${id}`);
        setInitialValues({
          title: data.title,
          description: data.description || '',
          // populated project object -> just the id for the select
          project: data.project?._id || data.project || '',
          status: data.status,
          priority: data.priority,
          dueDate: toDateInputValue(data.dueDate),
        });
      } catch (err) {
        setError(
          err.response?.status === 404
            ? 'Task not found.'
            : 'Failed to load the task. Please try again.'
        );
      }
    }
    loadTask();
  }, [id]);

  const handleUpdate = async (values) => {
    await api.put(`/tasks/${id}`, values);
    navigate('/tasks');
  };

  return (
    <div className="mx-auto max-w-2xl px-4">
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-white">Edit Task</h1>

      {error ? (
        <div className="space-y-4">
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300">
            {error}
          </p>
          <Link to="/tasks" className="inline-block text-sm text-indigo-400 hover:text-indigo-300">
            ← Back to Tasks
          </Link>
        </div>
      ) : !initialValues ? (
        <div className="h-80 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" />
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
          <TaskForm
            initialValues={initialValues}
            submitLabel="Save Changes"
            onSubmit={handleUpdate}
          />
        </div>
      )}
    </div>
  );
}

export default TaskEdit;
