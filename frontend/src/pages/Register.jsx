import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconArrowRight, IconLogo } from '../components/Icons';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Register() {
  const { user, loading, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const name = form.name.trim();
    const email = form.email.trim();
    if (!name) return setError('Please add a name');
    if (name.length > 100) return setError('Name must be at most 100 characters');
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return setError('Please add a valid email');
    }
    if (form.password.length < 8) return setError('Password must be at least 8 characters');
    if (form.password.length > 128) return setError('Password must be at most 128 characters');
    if (form.password !== form.confirmPassword) return setError('Passwords do not match');

    setSubmitting(true);
    try {
      await register(name, email, form.password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const labelClass = 'mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400';

  return (
    <div className="mx-auto max-w-md px-4">
      <div className="bento-card relative overflow-hidden p-8">
        <div className="pointer-events-none -right-12 -top-12 absolute h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />

        <div className="relative">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-400/25 bg-teal-500/15 text-teal-300">
              <IconLogo className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Create account</h2>
              <p className="text-xs text-slate-400">Start tracking your projects and tasks.</p>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-300"
            >
              {error}
            </p>
          )}

          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <div>
              <label htmlFor="name" className={labelClass}>
                Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                maxLength={100}
                placeholder="Your full name"
                value={form.name}
                onChange={handleChange}
                className="input-obsidian"
              />
            </div>
            <div>
              <label htmlFor="email" className={labelClass}>
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                placeholder="you@domain.com"
                value={form.email}
                onChange={handleChange}
                className="input-obsidian"
              />
            </div>
            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                placeholder="At least 8 characters"
                value={form.password}
                onChange={handleChange}
                className="input-obsidian"
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className={labelClass}>
                Confirm Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                maxLength={128}
                placeholder="Confirm your password"
                value={form.confirmPassword}
                onChange={handleChange}
                className="input-obsidian"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full">
              {submitting ? 'Creating account…' : 'Create Account'}
              {!submitting && <IconArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-teal-300 hover:text-teal-200">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Register;
