import { FormEvent, ReactElement, useState } from 'react';
import { AxiosError } from 'axios';
import Header from '../components/Header';
import type { UseMutationResult } from '@tanstack/react-query';
import { useAtom } from 'jotai';
import { useMutation } from '@tanstack/react-query';
import { ISignInParams, signInUser } from '../services/authService';
import { CurrentUser, currentUserAtom } from '../atoms/localStorageAtoms';
import { Link, useLocation, useNavigate } from 'react-router-dom';

function safeReturnPath(from: unknown) {
  return typeof from === 'string' && /^\/(?![/\\])/.test(from) ? from : '/';
}

function Login(): ReactElement {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [_, setCurrentUser] = useAtom(currentUserAtom);
  const location = useLocation();
  const navigate = useNavigate();

  const {
    isPending,
    error,
    mutate,
  }: UseMutationResult<CurrentUser, Error, ISignInParams> = useMutation<
    CurrentUser,
    Error,
    ISignInParams
  >({ mutationFn: signInUser, onSuccess: (data) => {
      localStorage.setItem('currentUser', JSON.stringify(data));
      setCurrentUser(data);
      navigate(safeReturnPath(location.state?.from), { replace: true });
    } });

  const submitHandler = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    mutate({ email, password });
  };
  return (
    <>
      <Header />
      <main className="flex justify-center px-4 py-10 sm:py-16">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <h1 className="page-title">Welcome back</h1>
            <p className="page-subtitle">Sign in to find auditions and connect with crews.</p>
          </div>
          <div className="card-pad sm:p-8">
            <form className="space-y-5" onSubmit={submitHandler} noValidate>
              {location.state?.message && (
                <p className="rounded-xl bg-brand-50 px-4 py-3 text-sm text-brand-700">
                  {location.state.message}
                </p>
              )}
              <div>
                <label htmlFor="email" className="field-label">
                  Email address
                </label>
                <input
                  type="email"
                  name="email"
                  id="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input"
                />
              </div>

              <div>
                <label htmlFor="password" className="field-label">
                  Password
                </label>
                <input
                  type="password"
                  name="password"
                  id="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input"
                />
              </div>

              {error && (
                <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">
                  {(error as AxiosError<{ message?: string }>).response?.data?.message ?? 'Sign in failed'}
                </p>
              )}

              <button className="btn-primary w-full" type="submit" disabled={isPending}>
                {isPending ? 'Signing in…' : 'Sign in'}
              </button>
            </form>
          </div>
          <p className="mt-6 text-center text-sm text-ink-soft">
            New to Crew Finder?{' '}
            <Link className="link" to="/signup">
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </>
  );
}

export default Login;
