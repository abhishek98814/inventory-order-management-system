import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../ui/Modal';
import { useCreateUser } from '../../hooks/useAdmin';
import { ROLES } from '../../constants/roles';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const emptyForm = (role) => ({ name: '', email: '', password: '', role });

const validate = (f) => {
  const e = {};
  if (f.name.trim().length < 2) e.name = 'Enter at least 2 characters';
  if (!EMAIL_RE.test(f.email.trim())) e.email = 'Enter a valid email';
  if (f.password.length < 8) e.password = 'Minimum 8 characters';
  return e;
};

const inputClass = (err) =>
  `mt-1 w-full rounded-lg border px-3 py-2 text-sm outline-none transition focus:ring-2 ${
    err
      ? 'border-red-400 focus:ring-red-200'
      : 'border-slate-300 focus:border-[#ec1346] focus:ring-rose-200'
  }`;

function Field({ label, error, children }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}

export default function CreateUserModal({ open, onClose, defaultRole = ROLES.WHOLESALER }) {
  const [form, setForm] = useState(emptyForm(defaultRole));
  const [errors, setErrors] = useState({});
  const createUser = useCreateUser();

  useEffect(() => {
    if (open) {
      setForm(emptyForm(defaultRole));
      setErrors({});
    }
  }, [open, defaultRole]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    createUser.mutate(
      {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      },
      {
        onSuccess: (user) => {
          toast.success(`${user.name} created`);
          onClose();
        },
        onError: (err) => toast.error(err?.response?.data?.message || 'Failed to create user'),
      }
    );
  };

  return (
    <Modal
      open={open}
      onClose={createUser.isPending ? () => {} : onClose}
      title="Add user"
      maxWidth="max-w-md"
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Full name" error={errors.name}>
          <input className={inputClass(errors.name)} value={form.name} onChange={set('name')} />
        </Field>

        <Field label="Email" error={errors.email}>
          <input type="email" className={inputClass(errors.email)} value={form.email} onChange={set('email')} />
        </Field>

        <Field label="Temporary password" error={errors.password}>
          <input
            type="password"
            autoComplete="new-password"
            className={inputClass(errors.password)}
            value={form.password}
            onChange={set('password')}
          />
        </Field>

        <Field label="Role">
          <select className={`${inputClass(false)} bg-white capitalize`} value={form.role} onChange={set('role')}>
            {Object.values(ROLES).map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </Field>

        <p className="text-xs text-slate-500">
          The account is active immediately. Share the password with the user securely.
        </p>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            disabled={createUser.isPending}
            className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={createUser.isPending}
            className="rounded-lg bg-[#ec1346] px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-[#c90f3a] disabled:opacity-60"
          >
            {createUser.isPending ? 'Creating...' : 'Create user'}
          </button>
        </div>
      </form>
    </Modal>
  );
}