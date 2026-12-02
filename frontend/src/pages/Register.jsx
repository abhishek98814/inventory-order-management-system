import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/axios';
import AuthShell from '../components/auth/AuthShell';
import TextField from '../components/ui/TextField';
import Button from '../components/ui/Button';

// 0 = too short, then one point each for: length, mixed case, a digit, a symbol
const getStrength = (pw) => {
  if (pw.length < 8) return 0;
  let score = 1;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score += 1;
  if (/\d/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;
  return score;
};

const LEVELS = [
  { label: 'Use at least 8 characters', color: 'bg-slate-200' },
  { label: 'Weak', color: 'bg-red-400' },
  { label: 'Okay', color: 'bg-amber-400' },
  { label: 'Good', color: 'bg-blue-500' },
  { label: 'Strong', color: 'bg-emerald-500' },
];

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/" replace />;

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const score = getStrength(form.password);
  const mismatch = form.confirm.length > 0 && form.confirm !== form.password;
  const canSubmit = score > 0 && form.confirm === form.password;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!canSubmit) return;
    setError('');
    setLoading(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(
        err.response?.status === 409
          ? 'An account with this email already exists'
          : getErrorMessage(err)
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Customers can start ordering straight away."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-medium text-blue-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {error && (
        <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg bg-red-50 px-3 py-2.5 text-sm text-red-700">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <TextField
          label="Full name"
          icon={User}
          autoComplete="name"
          placeholder="Your name"
          value={form.name}
          onChange={set('name')}
          minLength={2}
          maxLength={100}
          required
        />
        <TextField
          label="Email"
          icon={Mail}
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={form.email}
          onChange={set('email')}
          required
        />

        <div>
          <TextField
            label="Password"
            icon={Lock}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={set('password')}
            maxLength={72}
            required
            right={
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="rounded-md bg-transparent p-1.5 text-slate-400 hover:bg-transparent hover:text-slate-600"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            }
          />
          <div className="mt-2 flex gap-1.5">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  n <= score ? LEVELS[score].color : 'bg-slate-200'
                }`}
              />
            ))}
          </div>
          {form.password && <p className="mt-1 text-xs text-slate-500">{LEVELS[score].label}</p>}
        </div>

        <TextField
          label="Confirm password"
          icon={Lock}
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="Type it again"
          value={form.confirm}
          onChange={set('confirm')}
          error={mismatch ? 'Passwords do not match' : ''}
          required
        />

        <Button type="submit" size="lg" loading={loading} disabled={!canSubmit} className="w-full">
          {loading ? 'Creating account...' : 'Create account'}
        </Button>
      </form>
    </AuthShell>
  );
}