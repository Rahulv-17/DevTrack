import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import ProjectForm from '../components/ProjectForm';

const toDateInputValue = (value) => (value ? value.slice(0, 10) : '');

function ProjectEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [initialValues, setInitialValues] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadProject() {
      try {
        const { data } = await api.get(`/projects/${id}`);
        setInitialValues({
          name: data.name,
          description: data.description || '',
          startDate: toDateInputValue(data.startDate),
          deadline: toDateInputValue(data.deadline),
          status: data.status,
        });
      } catch (err) {
        setError(
          err.response?.status === 404
            ? 'Project not found.'
            : 'Failed to load the project. Please try again.'
        );
      }
    }
    loadProject();
  }, [id]);

  const handleUpdate = async (values) => {
    await api.put(`/projects/${id}`, values);
    navigate('/projects');
  };

  return (
    <div className="mx-auto max-w-2xl px-4">
      <p className="font-mono text-xs uppercase tracking-widest text-teal-400">
        Portfolio
      </p>
      <h1 className="mb-6 mt-1 font-display text-3xl font-bold tracking-tight text-white">
        Edit Project
      </h1>

      {error ? (
        <div className="space-y-4">
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
            {error}
          </p>
          <Link to="/projects" className="btn-secondary">
            ← Back to Projects
          </Link>
        </div>
      ) : !initialValues ? (
        <div className="h-72 animate-pulse rounded-2xl border border-white/[0.06] bg-[#0c0f17]" />
      ) : (
        <div className="bento-card p-6 sm:p-8">
          <ProjectForm
            initialValues={initialValues}
            submitLabel="Save Changes"
            onSubmit={handleUpdate}
          />
        </div>
      )}
    </div>
  );
}

export default ProjectEdit;
