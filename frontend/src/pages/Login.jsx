import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { IconArrowRight, IconLogo } from '../components/Icons';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function Login() {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/dashboard';

  const [form, setForm] = useState({ email: '', password: '' });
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

    const email = form.email.trim();
    if (!email || email.length > 254 || !EMAIL_REGEX.test(email)) {
      return setError('Please enter a valid email');
    }
    if (!form.password) return setError('Please enter your password');

    setSubmitting(true);
    try {
      await login(email, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4">
      <div className="bento-card relative overflow-hidden p-8">
        <div className="pointer-events-none -right-12 -top-12 absolute h-40 w-40 rounded-full bg-teal-500/10 blur-2xl" />

        <div className="relative">
          <div className="mb-6 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-400/25 bg-teal-500/15 text-teal-300">
              <IconLogo className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-bold text-white">Welcome back</h2>
              <p className="text-xs text-slate-400">Sign in to your DevTrack workspace.</p>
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
              <label htmlFor="email" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@domain.com"
                value={form.email}
                onChange={handleChange}
                className="input-obsidian"
              />
            </div>
            <div>
              <label htmlFor="password" className="mb-1.5 block text-xs font-medium uppercase tracking-wider text-slate-400">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                value={form.password}
                onChange={handleChange}
                className="input-obsidian"
              />
            </div>
            <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full">
              {submitting ? 'Signing in…' : 'Sign In'}
              {!submitting && <IconArrowRight className="h-4 w-4" />}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            Don't have an account?{' '}
            <Link to="/register" className="font-medium text-teal-300 hover:text-teal-200">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
