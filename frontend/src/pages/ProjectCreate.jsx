import { useNavigate } from 'react-router-dom';
import api from '../api/axiosInstance';
import ProjectForm from '../components/ProjectForm';

function ProjectCreate() {
  const navigate = useNavigate();

  const handleCreate = async (values) => {
    await api.post('/projects', values);
    navigate('/projects');
  };

  return (
    <div className="mx-auto max-w-2xl px-4">
      <p className="font-mono text-xs uppercase tracking-widest text-teal-400">
        Portfolio
      </p>
      <h1 className="mb-6 mt-1 font-display text-3xl font-bold tracking-tight text-white">
        New Project
      </h1>
      <div className="bento-card p-6 sm:p-8">
        <ProjectForm submitLabel="Create Project" onSubmit={handleCreate} />
      </div>
    </div>
  );
}

export default ProjectCreate;
