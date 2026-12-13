import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/AuthContext';
import { useSubmit } from '../shared/useSubmit';
import { AuthCard } from '../components/AuthCard';
import { FormField } from '../components/FormField';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const { error, submitting, run } = useSubmit();

  function update(field: keyof typeof form) {
    return (e: { target: { value: string } }) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (await run(() => register(form))) navigate('/events');
  }

  return (
    <AuthCard
      title="Create your account"
      subtitle="It only takes a minute."
      onSubmit={handleSubmit}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      {error && <Alert>{error}</Alert>}
      <FormField label="Name" autoComplete="name" required value={form.name} onChange={update('name')} />
      <FormField label="Email" type="email" autoComplete="email" required value={form.email} onChange={update('email')} />
      <FormField label="Password" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={update('password')} />
      <Button type="submit" className="w-full" disabled={submitting}>
        {submitting ? 'Creating account…' : 'Create account'}
      </Button>
    </AuthCard>
  );
}
