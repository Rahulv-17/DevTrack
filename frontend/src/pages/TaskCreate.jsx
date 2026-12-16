import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import TaskForm from '../components/TaskForm';

function TaskCreate() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const presetProject = searchParams.get('project') || '';

  const handleCreate = async (values) => {
    await api.post('/tasks', values);
    navigate('/tasks');
  };

  return (
    <div className="mx-auto max-w-2xl px-4">
      <p className="font-mono text-xs uppercase tracking-widest text-teal-400">
        Execution
      </p>
      <h1 className="mb-6 mt-1 font-display text-3xl font-bold tracking-tight text-white">
        New Task
      </h1>
      <div className="bento-card p-6 sm:p-8">
        <TaskForm
          initialValues={presetProject ? { project: presetProject } : undefined}
          submitLabel="Create Task"
          onSubmit={handleCreate}
        />
      </div>
    </div>
  );
}

export default TaskCreate;
