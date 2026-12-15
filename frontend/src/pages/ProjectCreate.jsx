import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import ProjectForm from '../components/ProjectForm';

// Create-project page. The form handles validation/errors; on success
// we go back to the list, where the new project appears.
function ProjectCreate() {
  const navigate = useNavigate();

  const handleCreate = async (values) => {
    await api.post('/projects', values);
    navigate('/projects');
  };

  return (
    <div className="mx-auto max-w-2xl px-4">
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-white">New Project</h1>
      <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <ProjectForm submitLabel="Create Project" onSubmit={handleCreate} />
      </div>
    </div>
  );
}

export default ProjectCreate;
