import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import TaskForm from '../components/TaskForm';

const toDateInputValue = (value) => (value ? value.slice(0, 10) : '');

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
      <p className="font-mono text-xs uppercase tracking-widest text-teal-400">
        Execution
      </p>
      <h1 className="mb-6 mt-1 font-display text-3xl font-bold tracking-tight text-white">
        Edit Task
      </h1>

      {error ? (
        <div className="space-y-4">
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </p>
          <Link to="/tasks" className="btn-secondary">
            ← Back to Tasks
          </Link>
        </div>
      ) : !initialValues ? (
        <div className="h-80 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17]" />
      ) : (
        <div className="bento-card p-6 sm:p-8">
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
