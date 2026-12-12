import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { CheckCircleIcon, EnvelopeIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline';
import { Logo } from '../components/Header';
import { confirmEmail } from '../services/authService';

function ConfirmEmail() {
  const { token } = useParams();
  const requestedToken = useRef<string | undefined>(undefined);
  const [message, setMessage] = useState('Confirming your email...');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!token) {
      setFailed(true);
      setMessage('This confirmation link is invalid.');
      return;
    }
    if (requestedToken.current === token) return;
    requestedToken.current = token;
    confirmEmail(token)
      .then(() => setMessage('Your email is confirmed. You can sign in now.'))
      .catch(() => {
        setFailed(true);
        setMessage('This confirmation link is invalid or has expired.');
      });
  }, [token]);

  const confirmed = !failed && message.startsWith('Your email');
  const Icon = failed ? ExclamationTriangleIcon : confirmed ? CheckCircleIcon : EnvelopeIcon;

  return (
    <main className="flex min-h-screen flex-col items-center px-4 py-10 sm:py-16">
      <div className="mb-8">
        <Logo />
      </div>
      <div className="card-pad w-full max-w-md text-center sm:p-8">
        <span
          className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${
            failed ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600'
          }`}
        >
          <Icon className="h-6 w-6" />
        </span>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-ink">Email confirmation</h1>
        <p className={`mt-2 text-sm ${failed ? 'text-red-600' : 'text-ink-soft'}`}>{message}</p>
        {confirmed && (
          <Link className="btn-primary mt-6 w-full" to="/login">
            Sign in
          </Link>
        )}
        {failed && (
          <Link className="btn-secondary mt-6 w-full" to="/login">
            Back to sign in
          </Link>
        )}
      </div>
    </main>
  );
}

export default ConfirmEmail;
