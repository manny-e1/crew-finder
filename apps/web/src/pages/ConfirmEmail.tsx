import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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

  return (
    <main className="mx-auto mt-12 max-w-md rounded-lg bg-white p-8 shadow">
      <h1 className="text-2xl font-semibold">Email confirmation</h1>
      <p className={failed ? 'mt-4 text-red-600' : 'mt-4'}>{message}</p>
      {!failed && message.startsWith('Your email') && (
        <Link className="mt-6 inline-block text-indigo-600" to="/login">
          Sign in
        </Link>
      )}
    </main>
  );
}

export default ConfirmEmail;
