import { useNavigate, useSearchParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import TaskForm from '../components/TaskForm';

// Create-task page. Supports ?project=<id> to preselect the project.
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
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-white">New Task</h1>
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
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
