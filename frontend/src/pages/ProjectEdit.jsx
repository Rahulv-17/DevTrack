import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api from '../api/axiosInstance';
import ProjectForm from '../components/ProjectForm';

// <input type="date"> needs yyyy-mm-dd; API dates are full ISO strings.
const toDateInputValue = (value) => (value ? value.slice(0, 10) : '');

// Edit-project page: loads the project, pre-fills the form, saves changes.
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
      <h1 className="mb-6 text-3xl font-bold tracking-tight text-white">Edit Project</h1>

      {error ? (
        <div className="space-y-4">
          <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-2 text-sm text-red-300">
            {error}
          </p>
          <Link to="/projects" className="inline-block text-sm text-indigo-400 hover:text-indigo-300">
            ← Back to Projects
          </Link>
        </div>
      ) : !initialValues ? (
        <div className="h-72 animate-pulse rounded-2xl border border-slate-800 bg-slate-900" />
      ) : (
        <div className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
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
