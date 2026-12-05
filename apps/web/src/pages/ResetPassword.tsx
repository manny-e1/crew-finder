import { FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { resetPassword } from '../services/authService';

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!token) {
      setMessage('This password reset link is invalid.');
      return;
    }
    setIsSubmitting(true);
    try {
      await resetPassword(token, password);
      navigate('/login', { replace: true, state: { message: 'Your password was updated.' } });
    } catch {
      setMessage('This password reset link is invalid or has expired.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="mx-auto mt-12 max-w-md rounded-lg bg-white p-8 shadow">
      <h1 className="text-2xl font-semibold">Choose a new password</h1>
      <form className="mt-6 space-y-4" onSubmit={submit}>
        <label className="block text-sm font-medium" htmlFor="password">
          New password
        </label>
        <input
          id="password"
          autoComplete="new-password"
          className="w-full rounded-lg border-gray-300"
          minLength={8}
          onChange={(event) => setPassword(event.target.value)}
          pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[^a-zA-Z0-9]).{8,}"
          required
          type="password"
          value={password}
        />
        <p className="text-sm text-gray-600">
          Use at least 8 characters with uppercase, lowercase, number, and symbol.
        </p>
        <button
          className="w-full rounded-md bg-indigo-600 py-2 text-white disabled:opacity-50"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? 'Updating...' : 'Update password'}
        </button>
      </form>
      {message && <p className="mt-4 text-red-600">{message}</p>}
      <Link className="mt-6 inline-block text-indigo-600" to="/login">
        Back to sign in
      </Link>
    </main>
  );
}

export default ResetPassword;
