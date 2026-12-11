import { FormEvent, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Logo } from '../components/Header';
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
    <main className="flex min-h-screen flex-col items-center px-4 py-10 sm:py-16">
      <div className="mb-8">
        <Logo />
      </div>
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="page-title">Choose a new password</h1>
          <p className="page-subtitle">Pick something strong that you don't use elsewhere.</p>
        </div>
        <div className="card-pad sm:p-8">
          <form className="space-y-5" onSubmit={submit}>
            <div>
              <label className="field-label" htmlFor="password">
                New password
              </label>
              <input
                id="password"
                autoComplete="new-password"
                className="input"
                minLength={8}
                onChange={(event) => setPassword(event.target.value)}
                pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[^a-zA-Z0-9]).{8,}"
                required
                type="password"
                value={password}
              />
              <p className="field-hint">
                Use at least 8 characters with uppercase, lowercase, number, and symbol.
              </p>
            </div>
            {message && (
              <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                {message}
              </p>
            )}
            <button className="btn-primary w-full" disabled={isSubmitting} type="submit">
              {isSubmitting ? 'Updating…' : 'Update password'}
            </button>
          </form>
        </div>
        <p className="mt-6 text-center text-sm">
          <Link className="link" to="/login">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

export default ResetPassword;
